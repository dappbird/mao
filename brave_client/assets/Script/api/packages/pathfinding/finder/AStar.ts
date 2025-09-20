import { PFBase, E_PFDiagonal } from "../PFBase";
import { PFGrid } from "../PFGrid";
import { E_PFNode } from "../PFNode";
import { PFUtils } from "../PFUtils";


/** A*寻路 */
export class AStar extends PFBase {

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
        const heuristic = this.heuristic;
        const abs = Math.abs;
        const dfunc = heuristic;

        if (gridSize > 0) {
            fromRow = Math.floor(fromRow / gridSize);
            fromCol = Math.floor(fromCol / gridSize);
            toRow = Math.floor(toRow / gridSize);
            toCol = Math.floor(toCol / gridSize);
        }
        grid.destroyNodes();

        const toNode = this.toNode = grid.getNode(toRow, toCol);
        const fromNode = this.fromNode = grid.getNode(fromRow, fromCol);
        const openList = this.openList = this.openList || new Array<Array<number>>();
        openList.push(fromNode);

        let path: Array<number>;

        while (openList.length > 0) {
            const node = openList.pop();
            node[E_PFNode.Closed] = 1;
            if (node === toNode) {
                path = PFUtils.backtrace(toNode);
                path = PFUtils.smoothenPath(path, grid);
                break;
            }

            const row = node[E_PFNode.Row];
            const col = node[E_PFNode.Col];
            const neighbors = grid.getNeighbors(row, col, E_PFDiagonal.IfAtMostOneObstacle);

            for (let i = 0, l = neighbors.length; i < l; i += 2) {
                const nr = neighbors[i];
                const nc = neighbors[i + 1];
                const neighbor = grid.getNode(nr, nc);
                if (neighbor[E_PFNode.Closed]) {
                    continue;
                }

                const d = dfunc(abs(nr - row), abs(nc - col));
                const newG = neighbor[E_PFNode.G] + d;

                if (neighbor[E_PFNode.Opened] === 0 || newG < neighbor[E_PFNode.G]) {
                    neighbor[E_PFNode.G] = newG;
                    if (neighbor[E_PFNode.H] === 0) {
                        neighbor[E_PFNode.H] = heuristic(abs(nr - toRow), abs(nc - toCol));
                    }
                    neighbor[E_PFNode.F] = neighbor[E_PFNode.G] + neighbor[E_PFNode.H];
                    neighbor[E_PFNode.Parent] = node[E_PFNode.ListIndex];

                    if (neighbor[E_PFNode.Opened] === 1) {
                        this.updateNode(neighbor);
                    }
                    else {
                        this.addNode(neighbor);
                        neighbor[E_PFNode.Opened] = 1;
                    }
                }
            }
        }

        openList.length = 0;
        this.fromNode = undefined;
        this.toNode = undefined;

        return path;
    }
}