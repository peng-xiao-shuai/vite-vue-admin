/*
 * @Description:
 * @Author: chenle
 * @Date: 2023-03-06 09:44:20
 * @LastEditors: chenle
 * @LastEditTime: 2023-03-19 15:55:54
 */
import { useSettingStore } from '@/stores'
import { ref, markRaw, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { setData } from 'el-plus-powerful-table-ts/es'
import { Edit, Remove } from '@element-plus/icons-vue'
import type { PowerfulTableHeader } from 'el-plus-powerful-table-ts'
import defaultData from '@/config/default-data'

export { defaultData }

export type RowType = {
  icon: string
  id: number
  roles: string[]
  username: string
  status: number
  createTime?: string
}

interface PowerfulTableData {
  list: RowType[]
  header: any[]
  total: number
  listQuery: {
    pageNum: number
    pageSize: number
    username?: string
    sortProp?: string
    sortOrder?: string
  }
}

const defaultFormData = {
  icon: '',
  id: -1,
  roles: [],
  username: '',
  status: -1,
  createTime: '',
}

const STORAGE_KEYS = {
  SEARCH_EXPANDED: 'admin_search_expanded',
  COLUMN_VISIBILITY: 'admin_column_visibility',
  LIST_STATE: 'admin_list_state',
}

const getStorage = (key: string, defaultValue: any = null) => {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : defaultValue
  } catch {
    return defaultValue
  }
}

const setStorage = (key: string, value: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    console.error('Storage error:', e)
  }
}

export const useData = <Row = any>() => {
  const settingStore = useSettingStore()

  const isSearchExpanded = ref(getStorage(STORAGE_KEYS.SEARCH_EXPANDED, true))

  watch(isSearchExpanded, (newVal) => {
    setStorage(STORAGE_KEYS.SEARCH_EXPANDED, newVal)
  })

  const columnVisibility = reactive<{ [key: string]: boolean }>(
    getStorage(STORAGE_KEYS.COLUMN_VISIBILITY, {
      id: true,
      username: true,
      roles: true,
      status: true,
      createTime: true,
      operation: true,
    }),
  )

  watch(
    columnVisibility,
    (newVal) => {
      setStorage(STORAGE_KEYS.COLUMN_VISIBILITY, newVal)
    },
    { deep: true },
  )

  const savedListState = getStorage(STORAGE_KEYS.LIST_STATE, {
    pageNum: 1,
    pageSize: 10,
    username: '',
    sortProp: '',
    sortOrder: '',
  })

  const allHeaders: PowerfulTableHeader<Row>[] = [
    {
      label: '编号',
      minWidth: '80',
      sortable: true,
      props: [
        {
          prop: 'id',
        },
      ],
    },
    {
      label: '帐号',
      overflowTooltip: true,
      props: [
        {
          prop: 'username',
        },
      ],
    },
    {
      label: '角色',
      props: [
        {
          type: 'slot',
          prop: '',
          slotName: 'roles',
        },
      ],
    },
    {
      label: '是否启用',
      props: [
        {
          prop: 'status',
          type: 'switch',
          data: setData<'switch'>({
            property: (row: any) => {
              return {
                activeColor: settingStore.themeColor['primary'],
                inactiveValue: 0,
                activeValue: 1,
                beforeChange: () => {
                  if (row.id == 1) {
                    ElMessage.warning('不允许停用！')
                  }
                  return true
                },
              }
            },
          }),
        },
      ],
    },
    {
      label: '添加时间',
      props: [
        {
          prop: 'createTime',
        },
      ],
    },
    {
      label: '操作',
      minWidth: '180px',
      props: [
        {
          type: 'btn',
          prop: '',
          data: setData<'btn'>([
            {
              text: '分配角色',
              params: 'occupyOne',
              property: {
                type: 'primary',
                icon: markRaw(Edit),
              },
            },
            {
              text: '删除',
              params: 'remove',
              property: {
                type: 'danger',
                icon: markRaw(Remove),
              },
            },
          ]),
        },
      ],
    },
  ]

  const columnOptions = [
    { label: '编号', value: 'id' },
    { label: '帐号', value: 'username' },
    { label: '角色', value: 'roles' },
    { label: '是否启用', value: 'status' },
    { label: '添加时间', value: 'createTime' },
    { label: '操作', value: 'operation' },
  ]

  const getColumnKey = (
    header: PowerfulTableHeader<Row>,
    index: number,
  ): string => {
    let prop: string | undefined
    if (Array.isArray(header.props)) {
      prop = header.props[0]?.prop
    } else if (header.props) {
      prop = header.props.prop
    }
    if (prop) return prop
    if (header.label === '操作') return 'operation'
    if (header.label === '角色') return 'roles'
    return `col_${index}`
  }

  const header = computed(() => {
    return allHeaders.filter((h, index) => {
      const key = getColumnKey(h, index)
      return columnVisibility[key] !== false
    })
  })

  const toggleColumn = (key: string) => {
    columnVisibility[key] = !columnVisibility[key]
  }

  const resetColumns = () => {
    Object.keys(columnVisibility).forEach((key) => {
      columnVisibility[key] = true
    })
  }

  const switchs = reactive({
    role: false,
    edit: false,
  })

  const powerfulTableData: PowerfulTableData = reactive({
    list: [],
    header: header.value,
    total: 0,
    listQuery: {
      pageNum: savedListState.pageNum || 1,
      pageSize: savedListState.pageSize || 10,
      username: savedListState.username || '',
      sortProp: savedListState.sortProp || '',
      sortOrder: savedListState.sortOrder || '',
    },
  })

  const saveListState = () => {
    setStorage(STORAGE_KEYS.LIST_STATE, {
      pageNum: powerfulTableData.listQuery.pageNum,
      pageSize: powerfulTableData.listQuery.pageSize,
      username: powerfulTableData.listQuery.username,
      sortProp: powerfulTableData.listQuery.sortProp,
      sortOrder: powerfulTableData.listQuery.sortOrder,
    })
  }

  const currentForm = ref<RowType>({ ...defaultFormData })

  const roleLists = ref<{ label: string; value: string }[]>([])

  return {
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
  }
}
