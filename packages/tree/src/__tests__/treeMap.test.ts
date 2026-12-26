import { expect, it, describe } from 'vitest'
import { treeMap } from '../treeMap'
import { Expect } from '@liuli-util/test'

describe('测试 treeMap', () => {
  interface Node {
    value: number
    label: string
    children?: Node[]
  }

  it('测试修改 children 的字段名', () => {
    const node: Node = {
      value: 1,
      label: '1',

      children: [
        {
          value: 2,
          label: '2',
        },
      ],
    }

    const options = {
      id: 'value',
      children: 'children',
    } as const

    const res1 = treeMap(
      [node],
      (node, path) => ({
        id: node.value,
        content: node.label,
        sub: node.children,
        path,
      }),
      options,
    )

    const expectRes = [
      {
        id: 1,
        content: '1',
        path: [1],

        sub: [
          {
            id: 2,
            content: '2',
            path: [1, 2],
          },
        ],
      },
    ]

    expect(res1).toEqual(expectRes)

    interface NewNode {
      id: number
      content: string
      sub?: Node[]
      path: number[]
    }

    const res2 = treeMap(
      [node],
      (node, path) =>
        ({
          id: node.value,
          content: node.label,
          sub: node.children,
          path,
        }) as NewNode,
      options,
    )

    expect(res2 as Expect<typeof res2, NewNode[]>).toEqual(expectRes)
  })

  it('将子树挂载到另外一颗树的指定节点上', () => {
    const node1 = {
      value: 1,
      label: '1',

      children: [
        {
          value: 2,
          label: '2',
        },
      ],
    }

    const node2 = {
      value: 3,
      label: '3',

      children: [
        {
          value: 4,
          label: '4',
        },
      ],
    }

    const res = treeMap(
      [node1],
      (node) => {
        if (node.value === 2) {
          node.children = [...(node.children || []), node2]
        }

        return node
      },
      {
        id: 'value',
        children: 'children',
      },
    )

    expect(res).toEqual([
      {
        value: 1,
        label: '1',

        children: [
          {
            value: 2,
            label: '2',

            children: [
              {
                value: 3,
                label: '3',

                children: [
                  {
                    value: 4,
                    label: '4',
                  },
                ],
              },
            ],
          },
        ],
      },
    ])
  })

  it('保留或重命名 children 时递归推导严格类型', () => {
    interface TreeItem {
      id: number
      meta?: any[]
      children?: TreeItem[]
    }

    const arr: TreeItem[] = [
      {
        id: 2,
        meta: ['a'],
        children: [{ id: 1, children: [{ id: 0 }] }],
      },
    ]

    const a = treeMap(
      arr,
      (item) => ({
        c: item.id + 1,
        d: '',
        meta: item.meta,
        children: item.children,
      }),
      {
        children: 'children',
        id: 'id',
      },
    )

    const nestedC = a.map((item) => item.children?.map((child) => child.children?.map((grandchild) => grandchild.c)))
    expect(nestedC as Expect<typeof nestedC, ((number[] | undefined)[] | undefined)[]>).toEqual([[[1]]])
    const meta = a[0].meta
    expect(meta as Expect<typeof meta, any[] | undefined>).toEqual(['a'])

    const spreadRes = treeMap(
      arr,
      (item) => ({
        ...item,
        c: item.id + 1,
      }),
      {
        children: 'children',
        id: 'id',
      },
    )
    const spreadC = spreadRes.map((item) =>
      item.children?.map((child) => child.children?.map((grandchild) => grandchild.c)),
    )
    expect(spreadC as Expect<typeof spreadC, ((number[] | undefined)[] | undefined)[]>).toEqual([[[1]]])

    const fallbackChildrenRes = treeMap(
      arr,
      (item) => ({
        c: item.id + 1,
        children: item.children ?? [],
      }),
      {
        children: 'children',
        id: 'id',
      },
    )
    const fallbackC = fallbackChildrenRes.map((item) =>
      item.children.map((child) => child.children.map((grandchild) => grandchild.c)),
    )
    expect(fallbackC as Expect<typeof fallbackC, number[][][]>).toEqual([[[1]]])

    const renamedRes = treeMap(
      arr,
      (item) => ({
        c: item.id + 1,
        sub: item.children,
      }),
      {
        children: 'children',
        id: 'id',
      },
    )
    const renamedC = renamedRes.map((item) => item.sub?.map((child) => child.sub?.map((grandchild) => grandchild.c)))
    expect(renamedC as Expect<typeof renamedC, ((number[] | undefined)[] | undefined)[]>).toEqual([[[1]]])

    const withoutChildren = treeMap(
      arr,
      (item) => ({
        c: item.id + 1,
        d: '',
      }),
      {
        children: 'children',
        id: 'id',
      },
    )
    expect(withoutChildren).toEqual([{ c: 3, d: '' }])
    // @ts-expect-error children was not returned by fn
    expect(withoutChildren[0].children).toBeUndefined()
  })

  it('支持 nullable 与必填 children 及联合返回类型', () => {
    interface NullableItem {
      id: number
      children: NullableItem[] | null
    }

    const nullableArr: NullableItem[] = [{ id: 1, children: [{ id: 2, children: null }] }]
    const nullableRes = treeMap(
      nullableArr,
      (item) => ({
        label: String(item.id),
        children: item.children,
      }),
      {
        id: 'id',
        children: 'children',
      },
    )
    const nullableLabels = nullableRes.map((item) => item.children?.map((child) => child.label))
    expect(nullableLabels as Expect<typeof nullableLabels, (string[] | undefined)[]>).toEqual([['2']])

    interface StrictItem {
      id: number
      children: StrictItem[]
    }
    const strictArr: StrictItem[] = [{ id: 1, children: [{ id: 2, children: [] }] }]
    const strictRes = treeMap(
      strictArr,
      (item) => ({
        code: String(item.id),
        children: item.children,
      }),
      {
        id: 'id',
        children: 'children',
      },
    )
    const strictCodes = strictRes.map((item) => item.children.map((child) => child.code))
    expect(strictCodes as Expect<typeof strictCodes, string[][]>).toEqual([['2']])
  })
})
