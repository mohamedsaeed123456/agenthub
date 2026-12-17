<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import type {
  McpConnectionInfoDto,
  McpInvocationDto,
  McpScope,
  OAuthConnectionDto,
} from '@/shared/contracts';
import type { MessageKey } from '@/i18n/messages';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue';
import EmptyState from '@/shared/components/EmptyState.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import PageHeader from '@/shared/components/PageHeader.vue';
import { useLocaleStore } from '@/i18n/locale.store';
import { toMessage } from '@/shared/utils/errors';
import { mcpApi } from '../api/mcp.api';
import { CHATGPT_PLUGINS_URL, claudeInstallUrl, cursorInstallUrl } from '../lib/install-links';
import {
  findConnectionForKind,
  matchAiClient,
  type AiClientKind,
} from '../lib/match-client';

const { t } = useI18n();
const locale = useLocaleStore();

const info = ref<McpConnectionInfoDto | null>(null);
const connections = ref<OAuthConnectionDto[]>([]);
const invocations = ref<McpInvocationDto[]>([]);
const loading = ref(true);
const refreshing = ref(false);
const error = ref<string | null>(null);
const notice = ref<string | null>(null);
const revokingId = ref<string | null>(null);
const pendingClient = ref<AiClientKind | null>(null);

const disconnectOpen = ref(false);
const disconnectTarget = ref<OAuthConnectionDto | null>(null);

let pollTimer: ReturnType<typeof setInterval> | null = null;

const scopeKeyMap: Record<McpScope, MessageKey> = {
  'stats:read': 'mcpScopeStatsRead',
  'companies:read': 'mcpScopeCompaniesRead',
  'companies:write': 'mcpScopeCompaniesWrite',
  'tasks:read': 'mcpScopeTasksRead',
  'tasks:write': 'mcpScopeTasksWrite',
  'users:read': 'mcpScopeUsersRead',
  'users:write': 'mcpScopeUsersWrite',
};

const hasConnection = computed(() => connections.value.length > 0);
const mcpUrl = computed(() => info.value?.mcpUrl ?? 'http://localhost:3001/mcp');

const unknownConnections = computed(() =>
  connections.value.filter((conn) => matchAiClient(conn) === null),
);

const clients = computed(() => {
  const kinds: AiClientKind[] = ['cursor', 'claude', 'chatgpt'];
  return kinds.map((id) => {
    const linked = findConnectionForKind(connections.value, id);
    return {
      id,
      title:
        id === 'cursor'
          ? t('mcpClientCursor')
          : id === 'claude'
            ? t('mcpClientClaude')
            : t('mcpClientChatgpt'),
      body:
        id === 'cursor'
          ? t('mcpConnectBodyCursor')
          : id === 'claude'
            ? t('mcpConnectBodyClaude')
            : t('mcpConnectBodyChatgpt'),
      connectCta:
        id === 'cursor'
          ? t('mcpConnectCtaCursor')
          : id === 'claude'
            ? t('mcpConnectCtaClaude')
            : t('mcpConnectCtaChatgpt'),
      linked,
    };
  });
});

function formatDate(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleString(locale.locale === 'ar' ? 'ar' : 'en');
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function startPolling(kind: AiClientKind) {
  stopPolling();
  let ticks = 0;
  pollTimer = setInterval(async () => {
    ticks += 1;
    try {
      connections.value = await mcpApi.connections();
      if (findConnectionForKind(connections.value, kind)) {
        pendingClient.value = null;
        notice.value = t('mcpConnectSuccess');
        stopPolling();
      }
    } catch {
      // keep waiting
    }
    if (ticks >= 40) stopPolling();
  }, 3000);
}

async function load() {
  error.value = null;
  try {
    const [connectionInfo, connectionList, invocationList] = await Promise.all([
      mcpApi.info(),
      mcpApi.connections(),
      mcpApi.invocations(),
    ]);
    info.value = connectionInfo;
    connections.value = connectionList;
    invocations.value = invocationList;
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    loading.value = false;
  }
}

async function refreshStatus() {
  refreshing.value = true;
  error.value = null;
  try {
    const [connectionList, invocationList] = await Promise.all([
      mcpApi.connections(),
      mcpApi.invocations(),
    ]);
    connections.value = connectionList;
    invocations.value = invocationList;
    if (connectionList.length) {
      pendingClient.value = null;
      stopPolling();
    }
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    refreshing.value = false;
  }
}

function connect(kind: AiClientKind) {
  if (findConnectionForKind(connections.value, kind)) return;

  error.value = null;
  notice.value = null;
  pendingClient.value = kind;

  if (kind === 'cursor') {
    window.open(cursorInstallUrl(mcpUrl.value), '_blank', 'noopener,noreferrer');
    notice.value = t('mcpConnectHintCursor');
    startPolling(kind);
    return;
  }

  if (kind === 'claude') {
    window.open(claudeInstallUrl(mcpUrl.value), '_blank', 'noopener,noreferrer');
    notice.value = t('mcpConnectHintClaude');
    startPolling(kind);
    return;
  }

  void navigator.clipboard.writeText(mcpUrl.value).then(
    () => {
      notice.value = t('mcpConnectHintChatgptCopied');
    },
    () => {
      notice.value = t('mcpConnectHintChatgpt');
    },
  );
  window.open(CHATGPT_PLUGINS_URL, '_blank', 'noopener,noreferrer');
  startPolling(kind);
}

function askDisconnect(conn: OAuthConnectionDto) {
  disconnectTarget.value = conn;
  disconnectOpen.value = true;
}

function closeDisconnect() {
  if (revokingId.value) return;
  disconnectOpen.value = false;
  disconnectTarget.value = null;
}

async function confirmDisconnect() {
  const target = disconnectTarget.value;
  if (!target) return;

  revokingId.value = target.clientId;
  error.value = null;
  notice.value = null;
  try {
    await mcpApi.revoke(target.clientId);
    connections.value = await mcpApi.connections();
    notice.value = t('mcpDisconnectDone');
    disconnectOpen.value = false;
    disconnectTarget.value = null;
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    revokingId.value = null;
  }
}

onMounted(load);
onUnmounted(stopPolling);
</script>

<template>
  <PageHeader :title="t('mcpTitle')" :description="t('mcpDesc')">
    <template #actions>
      <BaseButton
        class="w-full sm:w-auto"
        variant="secondary"
        :loading="refreshing"
        @click="refreshStatus"
      >
        {{ t('mcpRefresh') }}
      </BaseButton>
    </template>
  </PageHeader>

  <FormAlert :message="error" />
  <FormAlert v-if="notice" class="mb-4" :message="notice" tone="success" />

  <div
    class="mb-6 flex items-start gap-3 rounded-2xl border px-4 py-3 sm:px-5"
    :class="
      hasConnection
        ? 'border-brand/30 bg-brand/5 text-ink'
        : 'border-amber-200 bg-amber-50 text-amber-950'
    "
  >
    <span
      class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
      :class="hasConnection ? 'bg-brand' : 'bg-amber-500'"
    >
      {{ hasConnection ? '✓' : '!' }}
    </span>
    <div class="min-w-0">
      <p class="text-sm font-semibold">
        {{ hasConnection ? t('mcpStatusReady') : t('mcpStatusNeedConnect') }}
      </p>
      <p class="mt-0.5 text-sm opacity-80">{{ t('mcpConnectDesc') }}</p>
    </div>
  </div>

  <section class="mb-8">
    <h2 class="mb-1 font-display text-lg font-semibold text-ink">{{ t('mcpConnectTitle') }}</h2>
    <p class="mb-4 text-sm text-muted">{{ t('mcpConnectSubtitle') }}</p>

    <div class="grid gap-3 md:grid-cols-3">
      <article
        v-for="item in clients"
        :key="item.id"
        class="surface-card flex flex-col p-4 sm:p-5"
      >
        <div class="flex items-start justify-between gap-2">
          <h3 class="font-display text-base font-semibold text-ink">{{ item.title }}</h3>
          <span
            v-if="item.linked"
            class="shrink-0 rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand"
          >
            {{ t('mcpConnectedBadge') }}
          </span>
        </div>
        <p class="mt-2 flex-1 text-sm text-muted">
          {{ item.linked ? t('mcpAlreadyConnectedBody') : item.body }}
        </p>

        <BaseButton
          v-if="item.linked"
          class="mt-4 w-full"
          variant="danger"
          :loading="revokingId === item.linked.clientId"
          @click="askDisconnect(item.linked)"
        >
          {{ t('mcpRevoke') }}
        </BaseButton>
        <BaseButton
          v-else
          class="mt-4 w-full"
          :variant="pendingClient === item.id ? 'secondary' : 'primary'"
          :disabled="pendingClient !== null && pendingClient !== item.id"
          @click="connect(item.id)"
        >
          {{ pendingClient === item.id ? t('mcpConnectWaiting') : item.connectCta }}
        </BaseButton>
      </article>
    </div>

    <p class="mt-3 text-xs text-muted">{{ t('mcpConnectNote') }}</p>
  </section>

  <p v-if="loading" class="text-sm text-muted">{{ t('mcpLoading') }}</p>

  <template v-else>
    <section v-if="unknownConnections.length" class="mb-8">
      <h2 class="mb-3 font-display text-lg font-semibold text-ink">
        {{ t('mcpOtherConnectionsTitle') }}
      </h2>
      <ul class="flex flex-col gap-3">
        <li
          v-for="conn in unknownConnections"
          :key="conn.clientId"
          class="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div class="min-w-0">
            <h3 class="font-display text-sm font-semibold text-ink sm:text-base">
              {{ conn.clientName || conn.clientId }}
            </h3>
            <div class="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
              <span>{{ t('mcpConnectionConnected') }} · {{ formatDate(conn.createdAt) }}</span>
            </div>
          </div>
          <BaseButton
            size="sm"
            variant="danger"
            class="w-full shrink-0 sm:w-auto"
            :loading="revokingId === conn.clientId"
            @click="askDisconnect(conn)"
          >
            {{ t('mcpRevoke') }}
          </BaseButton>
        </li>
      </ul>
    </section>

    <section>
      <h2 class="mb-1 font-display text-lg font-semibold text-ink">{{ t('mcpActivityTitle') }}</h2>
      <p class="mb-3 text-sm text-muted">{{ t('mcpActivityDesc') }}</p>

      <EmptyState v-if="!invocations.length" :title="t('mcpActivityEmpty')" description="" />

      <ul v-else class="surface-card divide-y divide-line">
        <li
          v-for="item in invocations"
          :key="item.id"
          class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
        >
          <div class="flex min-w-0 items-center gap-2.5">
            <span
              class="h-2 w-2 shrink-0 rounded-full"
              :class="item.success ? 'bg-brand' : 'bg-danger'"
            />
            <span class="truncate font-semibold text-ink">{{ item.toolName }}</span>
            <span
              class="rounded-full bg-mist-2 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-muted"
            >
              {{ item.transport }}
            </span>
          </div>
          <div class="flex items-center gap-3 text-xs text-muted">
            <span v-if="item.clientName || item.clientId">
              {{ item.clientName || item.clientId }}
            </span>
            <span>{{ item.durationMs }}ms</span>
            <span>{{ formatDate(item.createdAt) }}</span>
          </div>
        </li>
      </ul>
    </section>
  </template>

  <ConfirmDialog
    :open="disconnectOpen"
    :title="t('mcpDisconnectTitle')"
    :message="t('mcpDisconnectConfirm')"
    :confirm-label="t('mcpRevoke')"
    :cancel-label="t('mcpDisconnectCancel')"
    danger
    :loading="Boolean(revokingId)"
    @confirm="confirmDisconnect"
    @cancel="closeDisconnect"
  />
</template>
