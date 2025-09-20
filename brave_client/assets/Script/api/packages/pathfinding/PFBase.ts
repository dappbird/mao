import { PFGrid } from './PFGrid'
import { PFHeuristic } from './PFHeuristic'
import { E_PFNode, PFNode } from './PFNode';
import { PFUtils } from './PFUtils';

/** 对角线选项 */
export const enum E_PFDiagonal {
    /**都可行 */
    Always,
    /**都不行 */
    Never,
    /**最多一个障碍 */
    IfAtMostOneObstacle,
    /**无障碍 */
    OnlyWhenNoObstacles,
    /**枚举数量 */
    Count
}

/** 寻路系统 */
export abstract class PFBase {
    /**开放表 */
    protected openList: Array<Array<number>>;
    /**开始节点 */
    protected fromNode: Array<number>;
    /**结束节点 */
    protected toNode: Array<number>;
    /**距离策略 */
    protected heuristic = PFHeuristic.manhattan;

    /**添加节点 */
    protected addNode(pfNode: Array<number>): void {
        const openList = this.openList;
        const f = pfNode[E_PFNode.F];
        let idx = 0;
        for (let i = openList.length - 1; i >= 0; i--) {
            if (openList[i][E_PFNode.F] >= f) {
                idx = i + 1;
                break;
            }
        }
        if (idx === openList.length) {
            openList.push(pfNode);
        }
        else {
            openList.splice(idx, 0, pfNode);
        }
    }

    /**更新节点 */
    protected updateNode(node: Array<number>): void {
        const openList = this.openList;
        const idx = openList.indexOf(node);
        if (idx >= 0) {
            openList.splice(idx, 1);
        }
        this.addNode(node);
    }

    /**获取上次寻路最靠近目标的路径 */
    public getLastCloseastPath(tr: number, tc: number): Array<number> {
        const pfNode = PFNode.getNeareastNode(tr, tc);
        if (pfNode) {
            const p = PFUtils.backtrace(pfNode);
            if (p.length >= 4) {
                return p;
            }
        }
    }

    /**
      * 寻找路径
      * @param fromRow 
      * @param fromCol 
      * @param toRow 
      * @param toCol 
      * @param grid 
      * @param gridSize 0-无，>0-fromRow到toCol传入的是坐标
      */
    public abstract findPath(fromRow: number, fromCol: number, toRow: number, toCol: number, grid: PFGrid, gridSize: number): Array<number>;
}