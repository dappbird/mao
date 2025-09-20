import { ITimer } from "../timer/ITimer";


/**遮罩 */
export class Mask extends cc.Mask {
    /**圆 */
    protected circles: number[];
    /**矩形 */
    protected rects: number[];


    public clearAll(): void {
        if (this.circles) {
            this.circles.length = 0;
        }
        if (this.rects) {
            this.rects.length = 0;
        }
    }

    /**添加打洞圆 */
    public addCircle(x: number, y: number, rw: number, rh: number): void {
        if (!this.circles) {
            this.circles = [];
        }
        this.circles.push(x, y, rw, rh);
        ITimer.callLater(this, this._updateGraphics);
    }

    /**添加打洞矩形 */
    public addRect(x: number, y: number, w: number, h: number): void {
        if (!this.rects) {
            this.rects = [];
        }
        this.rects.push(x, y, w, h);
        ITimer.callLater(this, this._updateGraphics);
    }

    /**更新 */
    private _updateGraphics(): void {
        const self = this as any;
        const g: cc.Graphics = self._graphics;
        const node = this.node as any;
        const width = node._contentSize.width;
        const height = node._contentSize.height;
        const x = -width * node._anchorPoint.x;
        const y = -height * node._anchorPoint.y;

        g.clear(false);

        //矩形
        const rs = this.rects;
        if (rs) {
            let idx = 0;
            while (idx < rs.length) {
                g.rect(rs[idx] + x, rs[idx + 1] + y, rs[idx + 2], rs[idx + 3]);
                idx += 4;
            }
        }

        //圆形
        const cs = this.circles;
        if (cs) {
            const sizes = self._segments;
            let idx = 0;

            while (idx < cs.length) {
                const points = Mask._calculateCircle(cs[idx] + x, cs[idx + 1] + y, cs[idx + 2], cs[idx + 3], sizes);
                for (let i = 0; i < sizes; ++i) {
                    const p = points[i];
                    if (i === 0) {
                        g.moveTo(p.x, p.y);
                    }
                    else {
                        g.lineTo(p.x, p.y);
                    }
                }
                g.close();
                idx += 4;
            }
        }

        //多边形
        if (cc.game.renderType === cc.game.RENDER_TYPE_CANVAS) {
            g.stroke();
        }
        else {
            g.fill();
        }
    }

    //////////////////////

    /**点信息 */
    private static _circlepoints = [];

    /**计算点信息 */
    private static _calculateCircle(dx: number, dy: number, rx: number, ry: number, segements: number) {
        const anglePerStep = Math.PI * 2 / segements;
        const cps = this._circlepoints;
        if (segements > cps.length) {
            for (let step = segements - cps.length; step >= 0; step--) {
                cps.push(cc.v2(0, 0));
            }
        }

        let aps = 0;
        for (let step = 0; step < segements; ++step) {
            const p = cps[step];
            p.x = rx * Math.cos(aps) + dx;
            p.y = ry * Math.sin(aps) + dy;
            aps += anglePerStep;
        }
        return cps;
    }
}