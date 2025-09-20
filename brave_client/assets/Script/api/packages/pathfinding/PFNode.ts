/**格子信息枚举 */
export const enum E_PFNode {
    /**行 */
    Row,
    /**列 */
    Col,
    /**可行走 */
    WalkAble,
    /**是否关闭 */
    Closed,
    /**是否在开放表中 */
    Opened,
    /**G值 */
    G,
    /**H值 */
    H,
    /**F值 */
    F,
    /**父格 */
    Parent,
    /**在池中 */
    InPool,
    /**索引序号 */
    ListIndex,
    /**枚举数量 */
    EnumCount
}

/** 寻路系统-节点 */
export class PFNode {
    /**所有节点 */
    private static nodeList: Array<Array<number>>;
    /**空闲节点 */
    private static nodePool: Array<Array<number>>;
    /**使用中节点 */
    private static usingPool: Array<Array<number>>;

    /**初始化 */
    public static init(clear = true): void {
        if (!this.nodePool) {
            this.nodePool = new Array<Array<number>>();
        }
        if (!this.nodeList) {
            this.nodeList = new Array<Array<number>>();
        }
        if (!this.usingPool) {
            this.usingPool = new Array<Array<number>>();
        }
        else {
            this.usingPool.length = 0;
        }

        //所有节点都进入回收池
        if (clear) {
            const list = this.nodeList;
            for (let i = list.length - 1; i >= 0; i--) {
                this.destroy(list[i]);
            }
        }

        // console.log('pf node size = ', this.nodeList.length);
    }

    /**回收 */
    public static destroy(pfNode: Array<number>): void {
        if (pfNode[E_PFNode.InPool] === 0) {
            pfNode[E_PFNode.InPool] = 1;
            this.nodePool.push(pfNode);
        }
    }

    /**获取父节点 */
    public static getParent(pfNode: Array<number>): Array<number> {
        const idx = pfNode[E_PFNode.Parent];
        if (idx >= 0) {
            return this.nodeList[idx];
        }
    }

    /**获取最近的点（一般是寻路不通时调用最近点） */
    public static getNeareastNode(tr: number, tc: number, g?: any, cellSize = 16): Array<number> {
        const list = this.usingPool;
        let idx = -1;
        let f = 999999999;

        for (let i = list.length - 1; i >= 0; i--) {
            const pfNode = list[i];
            const r = pfNode[E_PFNode.Row];
            const c = pfNode[E_PFNode.Col];
            if (r === tr && c === tc) {
                continue;
            }

            if (g) {
                g.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
            }

            const dr = r - tr;
            const dc = c - tc;
            const nf = dr * dr + dc * dc;
            if (nf < f) {
                f = nf;
                idx = i;
            }
        }

        if (idx >= 0) {
            return list[idx];
        }
    }

    /**获取一个可用节点 */
    public static getNode(): Array<number> {
        let pfNode: Array<number>;
        if (this.nodePool.length > 0) {
            pfNode = this.nodePool.pop();
        }
        else {
            pfNode = new Array<number>(E_PFNode.EnumCount);
            pfNode[E_PFNode.ListIndex] = this.nodeList.length;
            this.nodeList.push(pfNode);
        }
        this.usingPool.push(pfNode);

        pfNode[E_PFNode.WalkAble] = 1;
        pfNode[E_PFNode.Closed] = 0;
        pfNode[E_PFNode.Opened] = 0;
        pfNode[E_PFNode.G] = 0;
        pfNode[E_PFNode.H] = 0;
        pfNode[E_PFNode.F] = 0;
        pfNode[E_PFNode.Parent] = -1;
        pfNode[E_PFNode.InPool] = 0;

        return pfNode;
    }
}