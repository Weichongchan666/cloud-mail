<template>
  <el-dropdown trigger="click" :disabled="disabled" @command="(command) => emit('command', row, command)">
    <el-button size="small" :disabled="disabled" class="order-action-button">
      {{ t('sms.actions.title') }}<span class="order-action-chevron" aria-hidden="true">⌄</span>
    </el-button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item command="cancel">{{ t('sms.actions.cancel') }}</el-dropdown-item>
        <el-dropdown-item v-if="row.state === 'received'" command="finish">{{ t('sms.actions.finish') }}</el-dropdown-item>
        <el-dropdown-item command="replace">{{ t('sms.actions.replace') }}</el-dropdown-item>
        <el-dropdown-item divided command="prolong">{{ t('sms.actions.prolong') }}</el-dropdown-item>
        <el-dropdown-item command="reactivate">{{ t('sms.actions.reactivate') }}</el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup>
import { useI18n } from 'vue-i18n';

defineProps({ row: { type: Object, required: true }, disabled: Boolean });
const emit = defineEmits(['command']);
const { t } = useI18n();
</script>

<style scoped>
.order-action-button { padding-right: 7px; padding-left: 7px; }
.order-action-chevron { margin-left: 5px; font-size: 14px; }
</style>
