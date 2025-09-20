import { PFNode, E_PFNode } from '../../PFNode'
import { E_PFDiagonal } from '../../PFBase'
import { JPFBase } from './JPFBase';

/** JPS寻路-无障碍物 */
export class JPFNoObstacles extends JPFBase {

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
            if (this.jump(fromRow + dr, fromCol, fromRow, fromCol) || this.jump(fromRow, fromCol + dc, fromRow, fromCol)) {
                this.jumpRow = fromRow;
                this.jumpCol = fromCol;
                return true;
            }
        }
        else {
            if (dr !== 0) {
                if ((grid.isWalkable(fromRow, fromCol - 1) && !grid.isWalkable(fromRow - dr, fromCol - 1))
                    || (grid.isWalkable(fromRow, fromCol + 1) && !grid.isWalkable(fromRow - dr, fromCol + 1))) {
                    this.jumpRow = fromRow;
                    this.jumpCol = fromCol;
                    return true;
                }
            }
            else if (dc !== 0) {
                if ((grid.isWalkable(fromRow - 1, fromCol) && !grid.isWalkable(fromRow - 1, fromCol - dc))
                    || (grid.isWalkable(fromRow + 1, fromCol) && !grid.isWalkable(fromRow + 1, fromCol - dc))) {
                    this.jumpRow = fromRow;
                    this.jumpCol = fromCol;
                    return true;
                }
            }
        }

        if (grid.isWalkable(fromRow + dr, fromCol) && grid.isWalkable(fromRow, fromCol + dc)) {
            return this.jump(fromRow + dr, fromCol + dc, fromRow, fromCol);
        }

        return false;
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

            if (dr !== 0 && dc !== 0) {
                const right = grid.isWalkable(row, col + dc);
                const top = grid.isWalkable(row + dr, col);
                if (right) {
                    neighbors.push(row, col + dc);
                }
                if (top) {
                    neighbors.push(row + dr, col);
                }
                if (right && top) {
                    neighbors.push(row + dr, col + dc);
                }
            }
            else {
                if (dr !== 0) {
                    const top = grid.isWalkable(row + dr, col);
                    const right = grid.isWalkable(row, col + 1);
                    const left = grid.isWalkable(row, col - 1);

                    if (top) {
                        neighbors.push(row + dr, col);
                        if (right) {
                            neighbors.push(row + dr, col + 1);
                        }
                        if (left) {
                            neighbors.push(row + dr, col - 1);
                        }
                    }
                    if (right) {
                        neighbors.push(row, col + 1);
                    }
                    if (left) {
                        neighbors.push(row, col - 1);
                    }
                }
                else if (dc !== 0) {
                    const right = grid.isWalkable(row, col + dc);
                    const top = grid.isWalkable(row + 1, col);
                    const bottom = grid.isWalkable(row - 1, col);

                    if (right) {
                        neighbors.push(row, col + dc);
                        if (top) {
                            neighbors.push(row + 1, col + dc);
                        }
                        if (bottom) {
                            neighbors.push(row - 1, col + dc);
                        }
                    }
                    if (top) {
                        neighbors.push(row + 1, col);
                    }
                    if (bottom) {
                        neighbors.push(row - 1, col);
                    }
                }
            }
        }
        else {
            grid.getNeighbors(row, col, E_PFDiagonal.OnlyWhenNoObstacles, neighbors);
        }

        return neighbors;
    }
}