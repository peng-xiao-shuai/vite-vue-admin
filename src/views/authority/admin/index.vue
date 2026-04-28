<template>
  <div class="app-container">
    <el-card
      class="filter-container"
      :style="{ marginBottom: '20px' }"
      :shadow="defaultData.cardShadow"
    >
      <div class="operate-container">
        <div
          class="_flex _flex-align-center"
          style="cursor: pointer"
          @click="isSearchExpanded = !isSearchExpanded"
        >
          <i class="el-icon-search"></i>
          <span>筛选搜索</span>
          <el-icon class="ml-2" :class="{ 'is-rotate': isSearchExpanded }">
            <ArrowDown />
          </el-icon>
        </div>
        <div>
          <el-button
            style="float: right"
            type="primary"
            @click="handleSearch()"
          >
            查询搜索
          </el-button>
          <el-button
            style="float: right; margin-right: 15px"
            @click="handleResetSearch()"
          >
            重置
          </el-button>
        </div>
      </div>
      <transition name="el-zoom-in-top">
        <div v-show="isSearchExpanded" style="margin-top: 15px">
          <el-form :inline="true" :model="powerfulTableData.listQuery">
            <div class="screenForm">
              <el-form-item label="名称：">
                <el-input
                  v-model="powerfulTableData.listQuery.username"
                  placeholder="请输入账号名"
                  style="width: 80%"
                  clearable
                  @keyup.enter="handleSearch"
                />
              </el-form-item>
            </div>
          </el-form>
        </div>
      </transition>
    </el-card>

    <el-card :shadow="defaultData.cardShadow">
      <div class="operate-container">
        <div>
          <i class="el-icon-tickets"></i>
          <span>数据列表</span>
        </div>

        <div class="table-toolbar">
          <el-dropdown trigger="click" @command="handleColumnCommand">
            <el-button type="default" size="small">
              <el-icon><Setting /></el-icon>
              列设置
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="col in columnOptions"
                  :key="col.value"
                  :command="col.value"
                >
                  <el-checkbox
                    :model-value="columnVisibility[col.value]"
                    :label="col.value"
                  >
                    {{ col.label }}
                  </el-checkbox>
                </el-dropdown-item>
                <el-dropdown-item divided @click.stop="resetColumns">
                  重置列
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <div>
        <powerful-table
          ref="menuTable"
          :list="powerfulTableData.list"
          :header="header"
          :isSelect="false"
          :tableName="'menuTable'"
          :pagination-property="{
            total: powerfulTableData.total,
            pageSize: powerfulTableData.listQuery.pageSize,
            currentPage: powerfulTableData.listQuery.pageNum,
          }"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          @sort-change="handleSortChange"
          @component-event="handleComponentChange"
          @btn-click="handleBtnClick"
        >
          <template #roles="{ row }">
            <el-tag
              v-for="item in row.roles"
              :key="item"
              style="margin-right: 5px"
            >
              {{ roleLists.filter((i) => i.value == item)[0]?.label }}
            </el-tag>
          </template>
        </powerful-table>
      </div>
    </el-card>

    <el-dialog title="分配角色" v-model="switchs.role" width="30%">
      <el-select
        v-model="currentForm.roles"
        multiple
        placeholder="请选择"
        style="width: 80%"
      >
        <el-option
          v-for="item in roleLists"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
      <template #footer>
        <el-button @click="switchs.role = false">取 消</el-button>
        <el-button type="primary" @click="handleAddRole()">确 定</el-button>
      </template>
    </el-dialog>
  </div>
</template>
<script lang="ts" setup>
import { getUserList, userRemove } from '@/api/logins'
import { getRoleList } from '@/api/ums/role'
import { useData, RowType, defaultData } from './indexData'
import { Handlers } from 'el-plus-powerful-table-ts'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores'
import { ArrowDown, Setting } from '@element-plus/icons-vue'
import { onMounted, onBeforeUnmount } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'

const {
  header,
  switchs,
  powerfulTableData,
  currentForm,
  roleLists,
  isSearchExpanded,
  columnVisibility,
  columnOptions,
  toggleColumn,
  resetColumns,
  saveListState,
} = useData()

const userStore = useUserStore()
const router = useRouter()

// 获取用户列表
const getList = () => {
  getUserList(powerfulTableData.listQuery).then((res) => {
    powerfulTableData.list = res.data.data.list
    powerfulTableData.total = res.data.data.total
    saveListState()
  })
}

// 获取角色列表
const getRole = () => {
  getRoleList({ pageNum: 1, pageSize: 100 }).then((res) => {
    roleLists.value = res.data.data.list
  })
}

const handleSearch = () => {
  powerfulTableData.listQuery.pageNum = 1
  getList()
}

const handleSizeChange = (val: number) => {
  powerfulTableData.listQuery.pageSize = val
  getList()
}

const handleCurrentChange = (val: number) => {
  powerfulTableData.listQuery.pageNum = val
  getList()
}

const handleSortChange = (e: { prop: string; order: string | null }) => {
  powerfulTableData.listQuery.sortProp = e.prop || ''
  powerfulTableData.listQuery.sortOrder = e.order || ''
  getList()
}

const handleColumnCommand = (command: string) => {
  toggleColumn(command)
}

onMounted(() => {
  getRole()
  getList()
})

onBeforeRouteLeave((to, from, next) => {
  saveListState()
  next()
})

onBeforeUnmount(() => {
  saveListState()
})

const handleComponentChange: Handlers['component-event'] = (payload) => {
  switch (payload.componentName) {
    // 停用事件
    case 'switch':
      const e = payload.row
      if (userStore.userInfo.id == e.id && e.status === 0) {
        ElMessage.error('你的账号已被停用！')
      }
      break
  }
}

const handleBtnClick: Handlers['btn-click'] = ({ params, row }) => {
  console.log(row)
  switch (params) {
    case 'occupyOne':
      switchs.role = true
      Object.assign(currentForm, JSON.parse(JSON.stringify(row)))
      break
    case 'remove':
      remove(row)
      break
  }
}

const remove = (row: RowType) => {
  userRemove({ ids: [row.id] }).then(() => {
    ElMessage.success('删除成功！')
    getList()
  })
}

// 分配菜单
const handleAddRole = () => {
  switchs.role = false
  powerfulTableData.list = powerfulTableData.list.map((item: RowType) => {
    if (item.id == (currentForm.value as RowType).id) {
      item = currentForm.value as RowType
    }
    return item
  })
}

// 重置
const handleResetSearch = () => {
  Object.keys(powerfulTableData.listQuery).forEach((item: any) => {
    let arr = ['pageNum', 'pageSize']
    if (arr.indexOf(item) == -1) {
      ;(powerfulTableData.listQuery as { [s: string]: string | number })[item] =
        ''
    }
  })
  powerfulTableData.listQuery.pageNum = 1
  getList()
}
</script>

<style scoped>
.operate-container {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

._flex {
  display: flex;
}

._flex-align-center {
  align-items: center;
}

.ml-2 {
  margin-left: 8px;
}

.is-rotate {
  transform: rotate(180deg);
  transition: transform 0.3s;
}

.el-icon {
  transition: transform 0.3s;
}

.table-toolbar {
  display: flex;
  gap: 8px;
}
</style>
