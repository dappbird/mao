import { PFNode, E_PFNode } from '../../PFNode'
import { E_PFDiagonal } from '../../PFBase'
import { JPFBase } from './JPFBase';

/** JPS寻路-只直线走 */
export class JPFNeverMoveDiagonally extends JPFBase {

    /**跳点 */
    protected jump(fromRow: number, fromCol: number, toRow: number, toCol: number): boolean {
        const grid = this.grid;
        if (!grid.isWalkable(fromRow, fromCol)) {
            return false;
        }

        if (fromRow === this.toNode[E_PFNode.Row] && fromCol === this.toNode[E_PFNode.Col]) {
            this.jumpRow = fromRow;
            this.jumpCol = fromCol;
            return true;
        }

        const dr = fromRow - toRow;
        const dc = fromCol - toCol;

        if (dr !== 0) {
            if ((grid.isWalkable(fromRow, fromCol - 1) && !grid.isWalkable(fromRow - dr, fromCol - 1))
                || (grid.isWalkable(fromRow, fromCol + 1) && !grid.isWalkable(fromRow - dr, fromCol + 1))) {
                this.jumpRow = fromRow;
                this.jumpCol = fromCol;
                return true;
            }
            // if (this.jump(fromRow, fromCol + 1, fromRow, fromCol)
            //     || this.jump(fromRow, fromCol - 1, fromRow, fromCol)) {
            //     this.jumpRow = fromRow;
            //     this.jumpCol = fromCol;
            //     return true;
            // }
        }
        else if (dc !== 0) {
            if ((grid.isWalkable(fromRow - 1, fromCol) && !grid.isWalkable(fromRow - 1, fromCol - dc))
                || (grid.isWalkable(fromRow + 1, fromCol) && !grid.isWalkable(fromRow + 1, fromCol - dc))) {
                this.jumpRow = fromRow;
                this.jumpCol = fromCol;
                return true;
            }
            if (this.jump(fromRow + 1, fromCol, fromRow, fromCol)
                || this.jump(fromRow - 1, fromCol, fromRow, fromCol)) {
                this.jumpRow = fromRow;
                this.jumpCol = fromCol;
                return true;
            }
        }

        return this.jump(fromRow + dr, fromCol + dc, fromRow, fromCol);
    }

    /**寻找邻居 */
    protected findNeighbors(node: Array<number>, neighbors?: Array<number>): Array<number> {
        const grid = this.grid;
        const row = node[E_PFNode.Row];
        const col = node[E_PFNode.Col];
        const parent = PFNode.getParent(node);

        neighbors = neighbors || new Array<number>();
        neighbors.length = 0;

        if (parent) {
            const pr = parent[E_PFNode.Row];
            const pc = parent[E_PFNode.Col];
            let dr = row - pr;
            let dc = col - pc;

            dr = dr > 0 ? 1 : -1;
            dc = dc > 0 ? 1 : -1;

            if (dr !== 0) {
                if (grid.isWalkable(row, col + 1)) {
                    neighbors.push(row + dr, col + 1);
                }
                if (grid.isWalkable(row, col - 1)) {
                    neighbors.push(row + dr, col - 1);
                }
                if (grid.isWalkable(row + dr, col)) {
                    neighbors.push(row + dr, col);

                }
            }
            else if (dc !== 0) {
                if (grid.isWalkable(row + 1, col)) {
                    neighbors.push(row + 1, col);
                }
                if (grid.isWalkable(row - 1, col)) {
                    neighbors.push(row - 1, col);
                }
                if (grid.isWalkable(row, col + dc)) {
                    neighbors.push(row, col + dc);
                }
            }
        }
        else {
            grid.getNeighbors(row, col, E_PFDiagonal.Never, neighbors);
        }

        return neighbors;
    }
}