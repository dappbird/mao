import { PFGrid } from './PFGrid'
import { E_PFNode, PFNode } from './PFNode';

/** 寻路系统-工具 */
export class PFUtils {

    /**逆向获得路径 */
    public static backtrace(pfNode: Array<number>, path?: Array<number>): Array<number> {
        path = path || new Array<number>();
        path.length = 0;
        while (pfNode) {
            path.push(pfNode[E_PFNode.Row], pfNode[E_PFNode.Col]);
            pfNode = PFNode.getParent(pfNode);
        }

        //反向
        let t: number;
        let len = path.length;
        const count = len / 2;

        len--;
        for (let i = 0; i < count; i += 2) {
            t = path[i];
            path[i] = path[len - 1 - i];
            path[len - 1 - i] = t;

            t = path[i + 1];
            path[i + 1] = path[len - i];
            path[len - i] = t;
        }

        return path;
    }

    /** 展开路径*/
    public static expandPath(path: Array<number>, expanded?: Array<number>): Array<number> {
        expanded = expanded || new Array<number>();
        expanded.length = 0;

        const len = path.length;
        if (len >= 2) {
            for (let i = 0; i < len - 2; i += 2) {
                this.interpolate(path[i], path[i + 1], path[i + 2], path[i + 3], expanded, false);
            }
            expanded.push(path[len - 2], path[len - 1]);
        }

        return expanded;
    }

    /** 圆滑路径*/
    public static smoothenPath(path: Array<number>, grid: PFGrid): Array<number> {
        const len = path.length;
        const r0 = path[0];
        const c0 = path[1];
        const r1 = path[len - 2];
        const c1 = path[len - 1];
        let sr = r0;
        let sc = c0;
        const newPath = [sr, sc];

        for (let i = 2; i < len; i += 2) {
            const er = path[i];
            const ec = path[i + 1];
            const line = this.interpolate(sr, sc, er, ec, undefined, true);
            let blocked = false;
            for (let j = 2; j < line.length; j += 2) {
                if (!grid.isWalkable(line[j], line[j + 1])) {
                    blocked = true;
                    break;
                }
            }
            if (blocked) {
                sr = path[i - 2];
                sc = path[i - 1];
                newPath.push(sr, sc);
            }
        }
        newPath.push(r1, c1);
        return newPath;
    }

    /** 压缩路径*/
    public static compressPath(gridPath: Array<number>): Array<number> {
        // nothing to compress
        if (gridPath.length < 6) {
            return gridPath;
        }

        let compressed = [],
            sx = gridPath[0], // start x
            sy = gridPath[1], // start y
            px = gridPath[2], // second point x
            py = gridPath[3], // second point y
            dx = px - sx, // direction between the two points
            dy = py - sy, // direction between the two points
            lx, ly,
            ldx, ldy,
            sq, i;

        // normalize the direction
        sq = Math.sqrt(dx * dx + dy * dy);
        dx /= sq;
        dy /= sq;

        // start the new path
        compressed.push(sx, sy);

        for (i = 4; i < gridPath.length; i += 2) {

            // store the last point
            lx = px;
            ly = py;

            // store the last direction
            ldx = dx;
            ldy = dy;

            // next point
            px = gridPath[i];
            py = gridPath[i + 1];

            // next direction
            dx = px - lx;
            dy = py - ly;

            // normalize
            sq = Math.sqrt(dx * dx + dy * dy);
            dx /= sq;
            dy /= sq;

            // if the direction has changed, store the point
            if (Math.abs(dx - ldx) >= 0.001
                || Math.abs(dy - ldy) >= 0.001) {
                compressed.push(lx, ly);
            }
        }

        // store the last point
        compressed.push(px, py);

        return compressed;
    }

    /**插值 */
    public static interpolate(row0: number, col0: number, row1: number, col1: number, line: Array<number>, needLastOne: boolean): Array<number> {
        const dx = Math.abs(row1 - row0);
        const dy = Math.abs(col1 - col0);
        const sx = (row0 < row1) ? 1 : -1;
        const sy = (col0 < col1) ? 1 : -1;
        let err = dx - dy;

        line = line || new Array<number>();

        while (true) {
            if (row0 === row1 && col0 === col1) {
                if (needLastOne) {
                    line.push(row0, col0);
                }
                break;
            }

            line.push(row0, col0);

            const e2 = 2 * err;
            if (e2 > -dy) {
                err = err - dy;
                row0 = row0 + sx;
            }

            if (e2 < dx) {
                err = err + dx;
                col0 = col0 + sy;
            }
        }

        return line;
    }

    /**
   * 格子路径转换为坐标路径
   * @param sx 
   * @param sy 
   * @param tx 
   * @param ty 
   * @param gridPath 
   * @param tileWidth 
   * @param tileHeight 
   */
    public static extendToXYPath(sx: number, sy: number, tx: number, ty: number, gridPath: Array<number>, tileWidth: number, tileHeight: number): Array<number> {
        const xyPath = new Array<number>();
        const len = gridPath.length;
        let idx = 0;

        //第一点定位
        xyPath[idx++] = sx;
        xyPath[idx++] = sy;
        xyPath[idx++] = 0;

        //中间点定位
        for (let i = 2; i < len - 2; i += 2) {
            const r = gridPath[i];
            const c = gridPath[i + 1];
            const j = idx;
            idx += 3;

            xyPath[j] = (c + 0.5) * tileWidth;
            xyPath[j + 1] = (r + 0.5) * tileHeight;

            const dx = xyPath[j] - xyPath[j - 3];
            const dy = xyPath[j + 1] - xyPath[j - 2];
            xyPath[j + 2] = Math.sqrt(dx * dx + dy * dy);
        }

        //最后一点定位
        {
            const j = ((len >> 1) - 1) * 3;
            xyPath[j] = tx;
            xyPath[j + 1] = ty;

            let dx = 0;
            let dy = 0;
            if (j > 0) {
                dx = tx - xyPath[j - 3];
                dy = ty - xyPath[j - 2];
            }
            else {
                dx = tx - sx;
                dy = ty - sy;
            }
            xyPath[j + 2] = Math.sqrt(dx * dx + dy * dy);
        }

        return xyPath;
    }

    /**
     * 计算路径总路程
     * @param xyPath x-y
     */
    public static countDistance(xyPath: Array<number>): number {
        let dis = 0;
        for (let i = 0; i < xyPath.length; i += 3) {
            dis += xyPath[i + 2];
        }
        return dis;
    }

    /**获取当前在路劲的某一点的临时缓存 */
    private static pathDistancePoint = new cc.Vec3();

    /**
     *  获取当前路径点(z-0-未走完，1-已走完)
     * @param xyPath 路径信息 x-y
     * @param dis 已走完的路程
     */
    public static getPathPostion(xyPath: Array<number>, dis: number): cc.Vec3 {
        const p = this.pathDistancePoint;
        const len = xyPath.length;

        //先默认可走完
        p.z = 1;
        p.x = xyPath[len - 3];
        p.y = xyPath[len - 2];

        for (let i = 3; i < len; i += 3) {
            const d = xyPath[i + 2];
            if (d <= dis || d === 0) {
                dis -= d;
                continue;
            }

            //走不完重置路径
            const lx = xyPath[i - 3];
            const ly = xyPath[i - 2];
            const x = xyPath[i];
            const y = xyPath[i + 1];
            const dx = x - lx;
            const dy = y - ly;
            const r = dis / d;
            p.x = lx + dx * r;
            p.y = ly + dy * r;
            p.z = 0;
            break;
        }

        return p;
    }
}