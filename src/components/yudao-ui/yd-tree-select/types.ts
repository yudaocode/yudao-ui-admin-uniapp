export interface YdTreeSelectExpose {
  clear: () => void
  getCheckedKeys: (leafOnly?: boolean) => (number | string)[]
  getHalfCheckedKeys: () => (number | string)[]
  open: () => void
  setCheckedKeys: (keys: (number | string)[]) => void
}
