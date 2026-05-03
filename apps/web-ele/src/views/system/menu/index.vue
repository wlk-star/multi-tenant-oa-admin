<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  ElButton,
  ElCard,
  ElEmpty,
  ElTable,
  ElTabPane,
  ElTabs,
  ElTag,
} from 'element-plus';

import { getAllMenusApi, getMenuTreeApi } from '#/api';

type MenuListItem = Awaited<ReturnType<typeof getAllMenusApi>>[number];
type MenuTreeItem = Awaited<ReturnType<typeof getMenuTreeApi>>[number];

const loading = ref(false);
const menuList = ref<MenuListItem[]>([]);
const menuTree = ref<MenuTreeItem[]>([]);

const directoryCount = computed(
  () => menuList.value.filter((item) => item.menuType === 'DIRECTORY').length,
);
const pageCount = computed(
  () => menuList.value.filter((item) => item.menuType === 'MENU').length,
);
const buttonCount = computed(
  () => menuList.value.filter((item) => item.menuType === 'BUTTON').length,
);

async function loadMenus() {
  loading.value = true;
  try {
    const [flatList, tree] = await Promise.all([
      getAllMenusApi(),
      getMenuTreeApi(),
    ]);
    menuList.value = flatList;
    menuTree.value = tree;
  } finally {
    loading.value = false;
  }
}

function menuTypeTag(type?: string) {
  switch (type) {
    case 'DIRECTORY':
      return 'primary';
    case 'MENU':
      return 'success';
    case 'BUTTON':
      return 'warning';
    default:
      return 'info';
  }
}

function menuTypeLabel(type?: string) {
  switch (type) {
    case 'DIRECTORY':
      return '目录';
    case 'MENU':
      return '菜单';
    case 'BUTTON':
      return '按钮';
    default:
      return type || '-';
  }
}

onMounted(() => {
  void loadMenus();
});
</script>

<template>
  <Page
    description="查看系统菜单结构、页面路径和权限码映射。"
    title="菜单管理"
  >
    <div class="space-y-4">
      <div class="grid gap-4 md:grid-cols-3">
        <ElCard>
          <div class="text-sm text-gray-500">目录</div>
          <div class="mt-2 text-3xl font-semibold text-sky-600">
            {{ directoryCount }}
          </div>
        </ElCard>
        <ElCard>
          <div class="text-sm text-gray-500">菜单页</div>
          <div class="mt-2 text-3xl font-semibold text-emerald-600">
            {{ pageCount }}
          </div>
        </ElCard>
        <ElCard>
          <div class="text-sm text-gray-500">按钮权限</div>
          <div class="mt-2 text-3xl font-semibold text-amber-600">
            {{ buttonCount }}
          </div>
        </ElCard>
      </div>

      <ElCard shadow="never">
        <template #header>
          <div class="flex items-center justify-between">
            <span class="font-medium">菜单结构</span>
            <ElButton text type="primary" @click="loadMenus">刷新</ElButton>
          </div>
        </template>

        <ElTabs>
          <ElTabPane label="树形视图" name="tree">
            <ElTable
              v-loading="loading"
              :data="menuTree"
              border
              default-expand-all
              row-key="menuId"
            >
              <template #empty>
                <ElEmpty description="暂无菜单树数据" />
              </template>
              <ElTable.TableColumn label="名称" min-width="180" prop="menuName" />
              <ElTable.TableColumn label="编码" min-width="180" prop="menuCode" />
              <ElTable.TableColumn label="类型" min-width="100">
                <template #default="{ row }">
                  <ElTag :type="menuTypeTag(row.menuType)">
                    {{ menuTypeLabel(row.menuType) }}
                  </ElTag>
                </template>
              </ElTable.TableColumn>
              <ElTable.TableColumn label="路由" min-width="180" prop="menuPath" />
              <ElTable.TableColumn
                label="组件"
                min-width="220"
                prop="componentPath"
              />
              <ElTable.TableColumn
                label="权限码"
                min-width="180"
                prop="permissionCode"
              />
              <ElTable.TableColumn label="排序" min-width="90" prop="sortOrder" />
            </ElTable>
          </ElTabPane>

          <ElTabPane label="平铺列表" name="list">
            <ElTable v-loading="loading" :data="menuList" stripe>
              <template #empty>
                <ElEmpty description="暂无菜单列表数据" />
              </template>
              <ElTable.TableColumn label="名称" min-width="160" prop="menuName" />
              <ElTable.TableColumn label="编码" min-width="180" prop="menuCode" />
              <ElTable.TableColumn label="类型" min-width="100">
                <template #default="{ row }">
                  <ElTag :type="menuTypeTag(row.menuType)">
                    {{ menuTypeLabel(row.menuType) }}
                  </ElTag>
                </template>
              </ElTable.TableColumn>
              <ElTable.TableColumn label="路由" min-width="180" prop="menuPath" />
              <ElTable.TableColumn
                label="组件"
                min-width="220"
                prop="componentPath"
              />
              <ElTable.TableColumn label="显示" min-width="90">
                <template #default="{ row }">
                  <ElTag :type="row.isVisible ? 'success' : 'info'">
                    {{ row.isVisible ? '显示' : '隐藏' }}
                  </ElTag>
                </template>
              </ElTable.TableColumn>
              <ElTable.TableColumn label="缓存" min-width="90">
                <template #default="{ row }">
                  <ElTag :type="row.isCache ? 'warning' : 'info'">
                    {{ row.isCache ? '是' : '否' }}
                  </ElTag>
                </template>
              </ElTable.TableColumn>
              <ElTable.TableColumn
                label="权限码"
                min-width="180"
                prop="permissionCode"
              />
            </ElTable>
          </ElTabPane>
        </ElTabs>
      </ElCard>
    </div>
  </Page>
</template>
