<template>
  <el-select :model-value="uiStore.dark ? 'dark' : 'light'" :aria-label="$t('themeStyle')" @change="changeTheme">
    <el-option :label="$t('lightTheme')" value="light"/>
    <el-option :label="$t('darkTheme')" value="dark"/>
  </el-select>
</template>

<script setup>
import {useUiStore} from '@/store/ui.js';

const uiStore = useUiStore();

function changeTheme(theme) {
  uiStore.setDark(theme === 'dark');
}
</script>
