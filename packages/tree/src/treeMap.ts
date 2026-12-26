import { TreeOption } from './treeOption'

declare const TreeChildrenBrand: unique symbol

type MappedChildren = any[] & { readonly [TreeChildrenBrand]?: true }

type IsAny<T> = 0 extends 1 & T ? true : false

type IsMappedChildren<T> =
  IsAny<T> extends true ? false : T extends unknown ? (typeof TreeChildrenBrand extends keyof T ? true : false) : never

type BuiltIn =
  | Date
  | RegExp
  | Error
  | Map<any, any>
  | Set<any>
  | WeakMap<any, any>
  | WeakSet<any>
  | Promise<any>
  | ((...args: any[]) => any)

type HasMappedChildren<T, Seen = never> =
  IsAny<T> extends true
    ? false
    : T extends unknown
      ? IsMappedChildren<T> extends true
        ? true
        : T extends Seen
          ? false
          : T extends BuiltIn
            ? false
            : T extends readonly (infer U)[]
              ? HasMappedChildren<U, Seen | T>
              : T extends object
                ? true extends { [K in keyof T]: HasMappedChildren<T[K], Seen | T> }[keyof T]
                  ? true
                  : false
                : false
      : never

type ResolveTreeInner<R, Root> =
  IsAny<R> extends true
    ? any
    : R extends unknown
      ? IsMappedChildren<R> extends true
        ? ResolveTreeInner<Root, Root>[]
        : true extends HasMappedChildren<R>
          ? R extends object
            ? { [K in keyof R]: ResolveTreeInner<R[K], Root> }
            : R
          : R
      : never

type ResolveTree<R> = true extends HasMappedChildren<R> ? ResolveTreeInner<R, R> : R

type TreeMapChildren<V> = MappedChildren | (undefined extends V ? undefined : never) | (null extends V ? null : never)

type TreeMapInput<T extends object, C extends TreeOption<T>> = Omit<T, C['children']> &
  (undefined extends T[C['children']]
    ? { [K in C['children']]?: TreeMapChildren<T[K]> }
    : { [K in C['children']]: TreeMapChildren<T[K]> })

/**
 * 树结构映射
 * 使用深度优先算法
 * @param nodeList
 * @param fn
 * @param options
 */
export function treeMap<T extends object, C extends TreeOption<T>, R>(
  nodeList: T[],
  fn: (t: TreeMapInput<T, C>, path: T[C['id']][]) => R,
  options: C,
): ResolveTree<R>[] {
  function inner(nodeList: T[], parentPath: T[C['id']][]): any {
    return nodeList.map((node) => {
      const path = [...parentPath, node[options.id]]
      const children = node[options.children] as any as T[]
      if (!children) {
        return fn(node as any, path)
      }
      return fn(
        {
          ...node,
          [options.children]: inner(children, path),
        },
        path,
      )
    })
  }

  return inner(nodeList, [])
}
