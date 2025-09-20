import { PFNode, E_PFNode } from './PFNode'
import { E_PFDiagonal } from './PFBase'
import { MathUtils } from '../../math/MathUtils';


/** 寻路系统-网格 */
export class PFGrid {
    /**行数 */
    protected rowCount: number;
    /**列数 */
    protected colCount: number;
    /**格子大小 */
    protected cellSize: number;
    /**节点 */
    protected nodeList: {};
    /**可行走判定 */
    protected walkAbleCheckFunc: Function;
    /**可行走标志 */
    protected walkAbleMarks: Array<Array<boolean>>;


    /**
     * 构造函数
     * @param row 总行数
     * @param col 总列数
     * @param walkAbleCheck 可行走判定函数
     * @param mark 使用行走标记
     */
    public constructor(row: number, col: number, walkAbleCheck?: Function, mark = false) {
        this.nodeList = {};
        this.rowCount = 0;
        this.colCount = 0;
        this.cellSize = 0;
        this.walkAbleCheckFunc = walkAbleCheck;
        this.resetSize(row, col, mark);
    }

    /**释放 */
    public destroy(): void {
        this.destroyNodes();
        this.walkAbleCheckFunc = undefined;
        this.walkAbleMarks = undefined;
    }

    /**释放节点 */
    public destroyNodes(): void {
        this.nodeList = {};
        PFNode.init(true);
    }

    /**行数 */
    public getRowCount(): number {
        return this.rowCount;
    }

    /**列数 */
    public getColCount(): number {
        return this.colCount;
    }

    /**
     *  重置大小
     * @param row 
     * @param col 
     * @param mark 
     */
    public resetSize(row: number, col: number, mark = false): void {
        if (this.rowCount === row
            && this.colCount === col) {
            return;
        }
        this.rowCount = row;
        this.colCount = col;
        if (mark || this.walkAbleMarks) {
            const mark = this.walkAbleMarks = new Array<Array<boolean>>(row);
            for (let r = 0; r < row; r++) {
                mark[r] = new Array<boolean>(col);
            }
        }
    }

    /**获取格子大小 */
    public getCellSize(): number {
        return this.cellSize;
    }

    /**格子大小 */
    public setCellSize(size: number): void {
        this.cellSize = size;
    }

    /**获取节点 */
    public getNode(row: number, col: number): Array<number> {
        const list = this.nodeList;
        let node: Array<number>;

        if (list[row]) {
            node = list[row][col];
        }

        if (!node) {
            node = PFNode.getNode();
            node[E_PFNode.Row] = row;
            node[E_PFNode.Col] = col;
            node[E_PFNode.WalkAble] = this.isWalkable(row, col) ? 1 : 0;
            list[row] = list[row] || {};
            list[row][col] = node;
        }

        return node;
    }

    /**清空行走标志 */
    public clearMark(): void {
        const marks = this.walkAbleMarks;
        for (let r = this.rowCount - 1; r >= 0; r--) {
            const list = marks[r];
            for (let c = this.colCount - 1; c >= 0; c--) {
                list[c] = true;
            }
        }
    }

    /**设置行走标志 */
    public setMark(row: number, col: number, mark = false): void {
        if (row < 0
            || col < 0
            || row >= this.rowCount
            || col >= this.colCount) {
            return;
        }
        this.walkAbleMarks[row][col] = mark;
    }

    /**批量设置圆形行走标志 */
    public batchSetCircleMark(x: number, y: number, or: number, mark = false, toBig = true): void {
        const size = this.cellSize;
        const func = toBig ? Math.floor : Math.round;
        const func2 = toBig ? Math.round : Math.floor;
        const r1 = MathUtils.clamp(func((y - or) / size), 0, this.rowCount - 1);
        const r2 = MathUtils.clamp(func2((y + or) / size), 0, this.rowCount - 1);
        const c1 = MathUtils.clamp(func((x - or) / size), 0, this.colCount - 1);
        const c2 = MathUtils.clamp(func2((x + or) / size), 0, this.colCount - 1);
        const R = or * or;

        for (let r = r1; r <= r2; r++) {
            const dy = r * size - y;
            if (dy >= or || dy <= -or) {
                continue;
            }

            const maxDx = Math.sqrt(R - dy * dy);

            for (let c = c1; c <= c2; c++) {
                const dx = c * size - x;
                if ((dx >= 0 && dx < maxDx) || (dx < 0 && dx > -maxDx)) {
                    this.setMark(r, c, mark);
                }
            }
        }
    }

    /**批量设置矩形行走标志 */
    public batchSetRectMark(x: number, y: number, dx: number, dy: number, mark = false, toBig = true): void {
        const size = this.cellSize;
        const func = toBig ? Math.floor : Math.round;
        const func2 = toBig ? Math.round : Math.floor;
        const r1 = MathUtils.clamp(func((y - dy) / size), 0, this.rowCount - 1);
        const r2 = MathUtils.clamp(func2((y + dy) / size), 0, this.rowCount - 1);
        const c1 = MathUtils.clamp(func((x - dx) / size), 0, this.colCount - 1);
        const c2 = MathUtils.clamp(func2((x + dx) / size), 0, this.colCount - 1);
        for (let r = r1; r <= r2; r++) {
            for (let c = c1; c <= c2; c++) {
                this.setMark(r, c, mark);
            }
        }
    }

    /**是否可行走 */
    public isWalkable(row: number, col: number): boolean {
        if (row < 0
            || col < 0
            || row >= this.rowCount
            || col >= this.colCount) {
            return false;
        }

        //掩码判定
        const marks = this.walkAbleMarks;
        if (marks) {
            return marks[row][col];
        }

        //自定义判定
        if (this.walkAbleCheckFunc) {
            return this.walkAbleCheckFunc(row, col);
        }

        return false;
    }

    /**获取所有邻居 */
    public getNeighbors(row: number, col: number, diagonal: E_PFDiagonal, neighbors?: Array<number>): Array<number> {

        let s0 = false;
        let s1 = false;
        let s2 = false;
        let s3 = false;

        let d0 = false;
        let d1 = false;
        let d2 = false;
        let d3 = false;

        neighbors = neighbors || new Array<number>();

        // ↑
        if (this.isWalkable(row, col - 1)) {
            neighbors.push(row, col - 1);
            s0 = true;
        }
        // →
        if (this.isWalkable(row + 1, col)) {
            neighbors.push(row + 1, col);
            s1 = true;
        }
        // ↓
        if (this.isWalkable(row, col + 1)) {
            neighbors.push(row, col + 1);
            s2 = true;
        }
        // ←
        if (this.isWalkable(row - 1, col)) {
            neighbors.push(row - 1, col);
            s3 = true;
        }

        switch (diagonal) {
            case E_PFDiagonal.Never:
                return neighbors;

            case E_PFDiagonal.OnlyWhenNoObstacles:
                d0 = s3 && s0;
                d1 = s0 && s1;
                d2 = s1 && s2;
                d3 = s2 && s3;
                break;

            case E_PFDiagonal.IfAtMostOneObstacle:
                d0 = s3 || s0;
                d1 = s0 || s1;
                d2 = s1 || s2;
                d3 = s2 || s3;
                break;

            case E_PFDiagonal.Always:
                d0 = true;
                d1 = true;
                d2 = true;
                d3 = true;
                break;

            default:
                console.error('Incorrect value of diagonalMovement');
                break;
        }

        // ↖
        if (d0 && this.isWalkable(row - 1, col - 1)) {
            neighbors.push(row - 1, col - 1);
        }
        // ↗
        if (d1 && this.isWalkable(row + 1, col - 1)) {
            neighbors.push(row + 1, col - 1);
        }
        // ↘
        if (d2 && this.isWalkable(row + 1, col + 1)) {
            neighbors.push(row + 1, col + 1);
        }
        // ↙
        if (d3 && this.isWalkable(row - 1, col + 1)) {
            neighbors.push(row - 1, col + 1);
        }

        return neighbors;
    }
}