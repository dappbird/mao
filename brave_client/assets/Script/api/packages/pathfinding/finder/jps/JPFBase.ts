import { PFBase } from "../../PFBase";
import { E_PFNode } from "../../PFNode";
import { PFGrid } from "../../PFGrid";
import { PFUtils } from "../../PFUtils";

/** JPS寻路系统 */
export abstract class JPFBase extends PFBase {
    /**网格 */
    protected grid: PFGrid;
    /**拐点坐标 */
    protected jumpRow: number;
    /**拐点坐标 */
    protected jumpCol: number;
    /**邻居节点缓存 */
    private neighborsBuf: Array<number>;

    /**
     * 寻找路径
     * @param fromRow 
     * @param fromCol 
     * @param toRow 
     * @param toCol 
     * @param grid 
     * @param gridSize 0-无，>0-fromRow到toCol传入的是坐标
     */
    public findPath(fromRow: number, fromCol: number, toRow: number, toCol: number, grid: PFGrid, gridSize = 0): Array<number> {

        this.grid = grid;
        this.neighborsBuf = this.neighborsBuf || new Array<number>();

        if (gridSize > 0) {
            fromRow = Math.floor(fromRow / gridSize);
            fromCol = Math.floor(fromCol / gridSize);
            toRow = Math.floor(toRow / gridSize);
            toCol = Math.floor(toCol / gridSize);
        }

        grid.destroyNodes();

        const toNode = this.toNode = grid.getNode(toRow, toCol);
        const fromNode = this.fromNode = grid.getNode(fromRow, fromCol);
        if (!this.openList) {
            this.openList = new Array<Array<number>>();
        }
        const openList = this.openList;

        fromNode[E_PFNode.Opened] = 1;
        openList.push(fromNode);

        let path: Array<number>;
        while (openList.length > 0) {
            const node = openList.pop();
            node[E_PFNode.Closed] = 1;
            if (node === toNode) {
                path = PFUtils.backtrace(toNode);
                //  path = PFUtils.compressPath(path);
               // path = PFUtils.smoothenPath(path, grid);
                break;
            }
            this.identifySuccessors(node);
        }

        openList.length = 0;
        this.fromNode = undefined;
        this.toNode = undefined;

        return path;
    }

    /**识别下一节点 */
    protected identifySuccessors(pfNode: Array<number>): void {
        const grid = this.grid;
        const heuristic = this.heuristic;

        const abs = Math.abs;
        const dfunc = heuristic;

        const row = pfNode[E_PFNode.Row];
        const col = pfNode[E_PFNode.Col];
        const toRow = this.toNode[E_PFNode.Row];
        const toCol = this.toNode[E_PFNode.Col];

        const neighbors = this.findNeighbors(pfNode, this.neighborsBuf);
        const neighborLen = neighbors.length;

        for (let i = 0; i < neighborLen; i += 2) {
            this.jumpRow = -1;
            this.jump(neighbors[i], neighbors[i + 1], row, col);
            if (this.jumpRow === -1) {
                continue;
            }

            const jumpRow = this.jumpRow;
            const jumpCol = this.jumpCol;
            const jumpNode = grid.getNode(jumpRow, jumpCol);
            if (jumpNode[E_PFNode.Closed] === 1) {
                continue;
            }

            const d = dfunc(abs(jumpRow - row), abs(jumpCol - col));
            const newG = pfNode[E_PFNode.G] + d;    // next `g` value

            if (jumpNode[E_PFNode.Opened] === 0 || newG < jumpNode[E_PFNode.G]) {
                jumpNode[E_PFNode.G] = newG;
                if (jumpNode[E_PFNode.H] === 0) {
                    jumpNode[E_PFNode.H] = heuristic(abs(jumpRow - toRow), abs(jumpCol - toCol));
                }
                jumpNode[E_PFNode.F] = jumpNode[E_PFNode.G] + jumpNode[E_PFNode.H];
                jumpNode[E_PFNode.Parent] = pfNode[E_PFNode.ListIndex];

                if (jumpNode[E_PFNode.Opened] === 1) {
                    this.updateNode(jumpNode);
                }
                else {
                    this.addNode(jumpNode);
                    jumpNode[E_PFNode.Opened] = 1;
                }
            }
        }
    }

    /**跳点 */
    protected abstract jump(fromRow: number, fromCol: number, toRow: number, toCol: number): boolean;
    /**寻找邻居 */
    protected abstract findNeighbors(node: Array<number>, neighbors?: Array<number>): Array<number>;
}