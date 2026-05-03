<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  ElButton,
  ElCard,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElPagination,
  ElSelect,
  ElSpace,
  ElTable,
  ElTag,
} from 'element-plus';

import { getUserListApi } from '#/api';

type UserListItem = Awaited<ReturnType<typeof getUserListApi>>['list'][number];

const loading = ref(false);
const users = ref<UserListItem[]>([]);
const total = ref(0);

const query = reactive({
  page: 1,
  pageSize: 10,
  phone: '',
  status: undefined as number | undefined,
  username: '',
});

const activeCount = computed(
  () => users.value.filter((user) => user.status === 1).length,
);
const disabledCount = computed(
  () => users.value.filter((user) => user.status === 0).length,
);

async function loadUsers() {
  loading.value = true;
  try {
    const result = await getUserListApi({
      page: query.page,
      pageSize: query.pageSize,
      phone: query.phone || undefined,
      status: query.status,
      username: query.username || undefined,
    });
    users.value = result.list;
    total.value = result.total;
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  void loadUsers();
}

function handleReset() {
  query.username = '';
  query.phone = '';
  query.status = undefined;
  query.page = 1;
  void loadUsers();
}

function handlePageChange(page: number) {
  query.page = page;
  void loadUsers();
}

function handlePageSizeChange(pageSize: number) {
  query.pageSize = pageSize;
  query.page = 1;
  void loadUsers();
}

function formatRoles(user: UserListItem) {
  return user.roles?.map((role) => role.roleName).join(' / ') || '未分配角色';
}

function formatDate(value?: string) {
  if (!value) {
    return '-';
  }
  return new Date(value).toLocaleString('zh-CN');
}

onMounted(() => {
  void loadUsers();
});
</script>

<template>
  <Page
    description="查看当前租户下的账号、角色和登录状态。"
    title="用户管理"
  >
    <div class="space-y-4">
      <div class="grid gap-4 md:grid-cols-3">
        <ElCard>
          <div class="text-sm text-gray-500">当前页用户数</div>
          <div class="mt-2 text-3xl font-semibold">{{ users.length }}</div>
        </ElCard>
        <ElCard>
          <div class="text-sm text-gray-500">启用用户</div>
          <div class="mt-2 text-3xl font-semibold text-emerald-600">
            {{ activeCount }}
          </div>
        </ElCard>
        <ElCard>
          <div class="text-sm text-gray-500">禁用用户</div>
          <div class="mt-2 text-3xl font-semibold text-rose-600">
            {{ disabledCount }}
          </div>
        </ElCard>
      </div>

      <ElCard shadow="never">
        <ElForm inline @submit.prevent>
          <ElFormItem label="用户名">
            <ElInput
              v-model="query.username"
              clearable
              placeholder="按用户名筛选"
            />
          </ElFormItem>
          <ElFormItem label="手机号">
            <ElInput
              v-model="query.phone"
              clearable
              placeholder="按手机号筛选"
            />
          </ElFormItem>
          <ElFormItem label="状态">
            <ElSelect
              v-model="query.status"
              clearable
              placeholder="全部状态"
              style="width: 140px"
            >
              <ElOption :value="1" label="启用" />
              <ElOption :value="0" label="禁用" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem>
            <ElSpace>
              <ElButton type="primary" @click="handleSearch">查询</ElButton>
              <ElButton @click="handleReset">重置</ElButton>
            </ElSpace>
          </ElFormItem>
        </ElForm>
      </ElCard>

      <ElCard shadow="never">
        <template #header>
          <div class="flex items-center justify-between">
            <span class="font-medium">用户列表</span>
            <ElButton text type="primary" @click="loadUsers">刷新</ElButton>
          </div>
        </template>

        <ElTable v-loading="loading" :data="users" stripe>
          <template #empty>
            <ElEmpty description="暂无用户数据" />
          </template>
          <ElTable.TableColumn label="用户名" min-width="140" prop="username" />
          <ElTable.TableColumn label="姓名" min-width="120" prop="realName" />
          <ElTable.TableColumn label="手机号" min-width="140" prop="phone" />
          <ElTable.TableColumn label="邮箱" min-width="180" prop="email" />
          <ElTable.TableColumn label="角色" min-width="180">
            <template #default="{ row }">
              {{ formatRoles(row) }}
            </template>
          </ElTable.TableColumn>
          <ElTable.TableColumn label="状态" min-width="100">
            <template #default="{ row }">
              <ElTag :type="row.status === 1 ? 'success' : 'danger'">
                {{ row.status === 1 ? '启用' : '禁用' }}
              </ElTag>
            </template>
          </ElTable.TableColumn>
          <ElTable.TableColumn label="最近登录" min-width="180">
            <template #default="{ row }">
              {{ formatDate(row.lastLoginAt) }}
            </template>
          </ElTable.TableColumn>
          <ElTable.TableColumn label="更新时间" min-width="180">
            <template #default="{ row }">
              {{ formatDate(row.updatedAt) }}
            </template>
          </ElTable.TableColumn>
        </ElTable>

        <div class="mt-4 flex justify-end">
          <ElPagination
            :current-page="query.page"
            :page-size="query.pageSize"
            :page-sizes="[10, 20, 50]"
            :total="total"
            background
            layout="total, sizes, prev, pager, next"
            @current-change="handlePageChange"
            @size-change="handlePageSizeChange"
          />
        </div>
      </ElCard>
    </div>
  </Page>
</template>
