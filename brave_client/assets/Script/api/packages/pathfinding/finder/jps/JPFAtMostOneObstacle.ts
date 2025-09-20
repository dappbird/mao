import { PFNode, E_PFNode } from '../../PFNode'
import { E_PFDiagonal } from '../../PFBase'
import { JPFBase } from './JPFBase';

/** JPS寻路-最多一障碍物 */
export class JPFAtMostOneObstacle extends JPFBase {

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
        if (dr !== 0 && dc !== 0) {
            if ((grid.isWalkable(fromRow - dr, fromCol + dc) && !grid.isWalkable(fromRow - dr, fromCol))
                || (grid.isWalkable(fromRow + dr, fromCol - dc) && !grid.isWalkable(fromRow, fromCol - dc))) {
                this.jumpRow = fromRow;
                this.jumpCol = fromCol;
                return true;
            }
            if (this.jump(fromRow + dr, fromCol, fromRow, fromCol) || this.jump(fromRow, fromCol + dc, fromRow, fromCol)) {
                this.jumpRow = fromRow;
                this.jumpCol = fromCol;
                return true;
            }
        }
        else {
            if (dr !== 0) {
                if ((grid.isWalkable(fromRow + dr, fromCol + 1) && !grid.isWalkable(fromRow, fromCol + 1))
                    || (grid.isWalkable(fromRow + dr, fromCol - 1) && !grid.isWalkable(fromRow, fromCol - 1))) {
                    this.jumpRow = fromRow;
                    this.jumpCol = fromCol;
                    return true;
                }
            }
            else {
                if ((grid.isWalkable(fromRow + 1, fromCol + dc) && !grid.isWalkable(fromRow + 1, fromCol))
                    || (grid.isWalkable(fromRow - 1, fromCol + dc) && !grid.isWalkable(fromRow - 1, fromCol))) {
                    this.jumpRow = fromRow;
                    this.jumpCol = fromCol;
                    return true;
                }
            }
        }

        if (grid.isWalkable(fromRow + dr, fromCol) || grid.isWalkable(fromRow, fromCol + dc)) {
            return this.jump(fromRow + dr, fromCol + dc, fromRow, fromCol);
        }

        return false;
    }

    /**寻找邻居 */
    protected findNeighbors(pfNode: Array<number>, neighbors?: Array<number>): Array<number> {
        const grid = this.grid;
        const row = pfNode[E_PFNode.Row];
        const col = pfNode[E_PFNode.Col];
        const parent = PFNode.getParent(pfNode);

        neighbors = neighbors || new Array<number>();
        neighbors.length = 0;

        if (parent) {
            const pr = parent[E_PFNode.Row];
            const pc = parent[E_PFNode.Col];
            let dr = row - pr;
            let dc = col - pc;

            dr = dr > 0 ? 1 : -1;
            dc = dc > 0 ? 1 : -1;

            if (dr !== 0 && dc !== 0) {
                const up = grid.isWalkable(row, col + dc);
                const right = grid.isWalkable(row + dr, col);
                if (up) {
                    neighbors.push(row, col + dc);
                }
                if (right) {
                    neighbors.push(row + dr, col);
                }
                if (up || right) {
                    neighbors.push(row + dr, col + dc);
                }
                //是否有强迫邻居
                if (up && !grid.isWalkable(row - dr, col)) {
                    neighbors.push(row - dr, col + dc);
                }
                if (right && !grid.isWalkable(row, col - dc)) {
                    neighbors.push(row + dr, col - dc);
                }
            }
            else {
                if (dr === 0) {
                    if (grid.isWalkable(row, col + dc)) {
                        neighbors.push(row, col + dc);
                        if (!grid.isWalkable(row + 1, col)) {
                            neighbors.push(row + 1, col + dc);
                        }
                        if (!grid.isWalkable(row - 1, col)) {
                            neighbors.push(row - 1, col + dc);
                        }
                    }
                }
                else {
                    if (grid.isWalkable(row + dr, col)) {
                        neighbors.push(row + dr, col);
                        if (!grid.isWalkable(row, col + 1)) {
                            neighbors.push(row + dr, col + 1);
                        }
                        if (!grid.isWalkable(row, col - 1)) {
                            neighbors.push(row + dr, col - 1);
                        }
                    }
                }
            }
        }
        else {
            grid.getNeighbors(row, col, E_PFDiagonal.IfAtMostOneObstacle, neighbors);
        }

        return neighbors;
    }
}