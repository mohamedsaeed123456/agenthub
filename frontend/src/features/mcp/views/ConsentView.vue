<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import type { McpScope, OAuthPendingDto } from '@/shared/contracts';
import type { MessageKey } from '@/i18n/messages';
import { useI18n } from '@/i18n/useI18n';
import BaseButton from '@/shared/components/BaseButton.vue';
import FormAlert from '@/shared/components/FormAlert.vue';
import { toMessage } from '@/shared/utils/errors';
import { mcpApi } from '../api/mcp.api';

const { t } = useI18n();
const route = useRoute();

const pending = ref<OAuthPendingDto | null>(null);
const loading = ref(true);
const submitting = ref(false);
const error = ref<string | null>(null);

const scopeKeyMap: Record<McpScope, MessageKey> = {
  'stats:read': 'mcpScopeStatsRead',
  'companies:read': 'mcpScopeCompaniesRead',
  'companies:write': 'mcpScopeCompaniesWrite',
  'tasks:read': 'mcpScopeTasksRead',
  'tasks:write': 'mcpScopeTasksWrite',
  'users:read': 'mcpScopeUsersRead',
  'users:write': 'mcpScopeUsersWrite',
};

const requestId = computed(() => {
  const raw = route.query.rid;
  return typeof raw === 'string' ? raw : '';
});

const clientLabel = computed(
  () => pending.value?.clientName || pending.value?.clientId || t('mcpConsentUnknownClient'),
);

async function load() {
  error.value = null;
  if (!requestId.value) {
    error.value = t('mcpConsentMissing');
    loading.value = false;
    return;
  }

  try {
    pending.value = await mcpApi.pending(requestId.value);
  } catch (e) {
    error.value = toMessage(e);
  } finally {
    loading.value = false;
  }
}

async function decide(approve: boolean) {
  if (!requestId.value) return;
  submitting.value = true;
  error.value = null;
  try {
    const result = await mcpApi.consent(requestId.value, approve);
    window.location.assign(result.redirectUrl);
  } catch (e) {
    error.value = toMessage(e);
    submitting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div class="mx-auto max-w-lg">
    <p class="text-sm font-semibold uppercase tracking-[0.18em] text-brand">
      {{ t('mcpConsentEyebrow') }}
    </p>
    <h1 class="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
      {{ t('mcpConsentTitle') }}
    </h1>
    <p class="mt-2 text-sm text-muted">{{ t('mcpConsentDesc') }}</p>

    <FormAlert class="mt-4" :message="error" />

    <p v-if="loading" class="mt-6 text-sm text-muted">{{ t('mcpLoading') }}</p>

    <div v-else-if="pending" class="mt-6 space-y-5">
      <div class="rounded-2xl border border-line bg-surface p-5 shadow-sm">
        <p class="text-xs font-bold uppercase tracking-wide text-muted">
          {{ t('mcpConsentApp') }}
        </p>
        <p class="mt-1 font-display text-lg font-semibold text-ink">{{ clientLabel }}</p>

        <p class="mt-4 text-xs font-bold uppercase tracking-wide text-muted">
          {{ t('mcpConsentPermissions') }}
        </p>
        <ul class="mt-2 space-y-1.5">
          <li
            v-for="scope in pending.scopes"
            :key="scope"
            class="rounded-lg bg-mist px-3 py-2 text-sm text-ink"
          >
            {{ t(scopeKeyMap[scope]) }}
          </li>
        </ul>
      </div>

      <div class="flex flex-col gap-2 sm:flex-row-reverse">
        <BaseButton class="w-full sm:flex-1" :loading="submitting" @click="decide(true)">
          {{ t('mcpConsentAllow') }}
        </BaseButton>
        <BaseButton
          class="w-full sm:flex-1"
          variant="secondary"
          :disabled="submitting"
          @click="decide(false)"
        >
          {{ t('mcpConsentDeny') }}
        </BaseButton>
      </div>
    </div>
  </div>
</template>
