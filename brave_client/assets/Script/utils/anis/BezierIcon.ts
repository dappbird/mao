import { MathUtils } from "../../api/math/MathUtils";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { Vec2 } from "../../api/struct/Vec2";
import { ITimer } from "../../api/timer/ITimer";
import { ApiUtils } from "../../api/utils/ApiUtils";


/**时间回调 */
export type BezierIconTimeCb = (t: number) => number;
/**节点更新回调 */
export type BezierItemNodeCb = (icon: cc.Node, t: number) => void;
/**节点销毁回调 */
export type BezierIconDestroyCb = (icon: cc.Node) => void;


/**
 * 移动图标通用配置
 */
export interface BezierIconConfiguration {
    /**创建总时间，默认-618 */
    readonly delay?: number;
    /**飞行时间 默认888*/
    readonly duraction?: number;
    /**显示依附节点，默认窗体上层*/
    readonly showLayer?: cc.Node;
    /**控制点是否垂直于节点连线，默认-true */
    readonly ctrlVertical?: boolean;
    /**控制点偏移范围高最小，默认 128 */
    readonly ctrlOffsetMinY?: number;
    /**控制点偏移范围高最大，默认 374 */
    readonly ctrlOffsetMaxY?: number;
    /**控制点偏移范围宽最小，默认 0 */
    readonly ctrlOffsetMinX?: number;
    /**控制点偏移范围宽最大，默认 0 */
    readonly ctrlOffsetMaxX?: number;

    /**进度回调-默认 null */
    readonly timeCb?: BezierIconTimeCb;
    /**图标回调-默认 null */
    readonly iconCb?: BezierItemNodeCb;
    /**释放回调-默认 null */
    readonly destroyCb?: BezierIconDestroyCb;
}


/**默认配置 */
const DEFAULT_CONFIG = {
    delay: 618,
    duraction: 888,
    ctrlVertical: true,
    ctrlOffsetMinY: 128,
    ctrlOffsetMaxY: 374,
    ctrlOffsetMinX: 0,
    ctrlOffsetMaxX: 0,
};


/**
 * 贝塞尔曲线移动图标
 */
export class BezierIcon {

    /**节点 */
    protected icon: cc.Node;
    /**开始时间 */
    protected startTime = 0;
    /**结束时间 */
    protected endTime = 0;
    /**控制点 */
    protected ctrlPos = Vec2.create(false);


    private constructor() {

    }


    /**
     * 释放
     */
    public destroy(): void {
        if (this.icon) {
            this.icon.destroy();
            this.icon = null;
        }
        this.startTime = 0;
        this.endTime = 0;

        if (- 1 === BezierIcon.POOL.indexOf(this)) {
            BezierIcon.POOL.push(this)
        }
    }

    /**缓存池 */
    private static POOL: BezierIcon[] = [];

    /**创建一个新的 */
    protected static create(): BezierIcon {
        const v = this.POOL.pop() || new BezierIcon();
        return v;
    }


    /**
     * 移动到某个图标点
     * @param prefab icon节点
     * @param dst 目标点
     * @param src 起始点
     * @param count 数量
     */
    public static moveTo(
        prefab: cc.Node | cc.Prefab,
        dst: cc.Node,
        src: cc.Node,
        count: number,
        config: BezierIconConfiguration,
    ): void {

        if (!prefab
            || !dst
            || !src
            || !dst.parent
            || !src.parent) {
            console.warn('不合理的贝塞尔icon参数！');
            return;
        }

        //参数匹配
        const delay = config.delay || DEFAULT_CONFIG.delay;
        const duraction = config.duraction || DEFAULT_CONFIG.duraction;
        const showLayer: cc.Node = config.showLayer || WndMgr.getTopLayer();
        const ctrlVertical = config.ctrlVertical || DEFAULT_CONFIG.ctrlVertical;
        const ctrlOffsetMinY = config.ctrlOffsetMinY || DEFAULT_CONFIG.ctrlOffsetMinY;
        const ctrlOffsetMaxY = config.ctrlOffsetMaxY || DEFAULT_CONFIG.ctrlOffsetMaxY;
        const ctrlOffsetMinX = config.ctrlOffsetMinX || DEFAULT_CONFIG.ctrlOffsetMinX;
        const ctrlOffsetMaxX = config.ctrlOffsetMaxX || DEFAULT_CONFIG.ctrlOffsetMaxX;
        const timeCb = config.timeCb;
        const iconCb = config.iconCb;
        const destroyCb = config.destroyCb;

        //坐标计算
        const srcPos = Vec2.create(false);
        const dstPos = Vec2.create(false);
        {
            srcPos.x = src.x;
            srcPos.y = src.y;
            src.parent.convertToWorldSpaceAR(srcPos, srcPos);
            showLayer.convertToNodeSpaceAR(srcPos, srcPos);

            dstPos.x = dst.x;
            dstPos.y = dst.y;
            dst.parent.convertToWorldSpaceAR(dstPos, dstPos);
            showLayer.convertToNodeSpaceAR(dstPos, dstPos);
        }

        const initTime = ITimer.getClientTime();
        const itemList: BezierIcon[] = [];
        const v2 = Vec2.create(false);
        let created = 0;

        const update = () => {
            const now = ITimer.getClientTime();
            const need = Math.min(count, delay > 0 ? Math.floor((now - initTime) / (delay / count)) : count);
            const newNum = need - created;

            //创建新的
            if (newNum > 0 && !ApiUtils.isDestroyed(prefab)) {
                for (let i = 0; i < newNum; i++) {
                    const item = BezierIcon.create();
                    itemList.push(item);
                    item.startTime = now;
                    item.endTime = now + duraction;

                    const icon = item.icon = NodeUtils.instantiate(prefab);
                    icon.zIndex = 1 + created + i;
                    showLayer.addChild(icon);

                    //随机控制点
                    const ctrl = item.ctrlPos;
                    const t = Math.random() < 0.5 ? 1 : -1;
                    const dx = MathUtils.random(ctrlOffsetMinX, ctrlOffsetMaxX);
                    const dy = MathUtils.random(ctrlOffsetMinY, ctrlOffsetMaxY);

                    if (ctrlVertical) {
                        const initr = Math.atan2(dstPos.y - srcPos.y, dstPos.x - srcPos.x);
                        const x1 = Math.cos(initr) * dx;
                        const y1 = Math.sin(initr) * dx;

                        const radians = initr + Math.PI / 2 * t;
                        const x2 = Math.cos(radians) * dy;
                        const y2 = Math.sin(radians) * dy;

                        ctrl.x = srcPos.x + x1 + x2;
                        ctrl.y = srcPos.y + y1 + y2;
                    }
                    else {
                        ctrl.x = srcPos.x + t * dy;     //刚刚好垂直，所以 dx dy是反的
                        ctrl.y = srcPos.y + (srcPos.y < dstPos.y ? dx : -dx);
                    }
                }
            }

            for (let i = itemList.length - 1; i >= 0; i--) {
                const item = itemList[i];
                if (now > item.endTime + 16) {
                    destroyCb && destroyCb(item.icon);
                    item.destroy();
                    itemList.splice(i, 1);
                    continue;
                }

                let t = MathUtils.clamp((now - item.startTime) / duraction, 0, 1);
                if (timeCb) {
                    t = timeCb(t);
                }

                //计算坐标
                this.getBezierPos(t, srcPos, item.ctrlPos, dstPos, v2);
                item.icon.setPosition(v2);

                if (iconCb) {
                    iconCb(item.icon, t);
                }
            }

            created += newNum;

            //完全创建好了
            if (created >= count && itemList.length === 0) {
                ITimer.clear(this, update);
                v2.autoRecover();
                srcPos.autoRecover();
                dstPos.autoRecover();
            }
        };

        update();

        if (created < count) {
            ITimer.frameLoop(1, this, update);
        }
    }


    /**
     * 获取贝塞尔曲线点
     * @param t 
     * @param src 
     * @param ctrl 
     * @param dst 
     * @param out 
     */
    private static getBezierPos(t: number, src: Vec2, ctrl: Vec2, dst: Vec2, out: Vec2): Vec2 {
        if (t === 0) {
            return out.setTo(src);
        }
        if (t === 1) {
            return out.setTo(dst);
        }

        const a = (1 - t) * (1 - t);
        const b = 2 * t * (1 - t);
        const c = t * t;

        out.x = a * src.x + b * ctrl.x + c * dst.x;
        out.y = a * src.y + b * ctrl.y + c * dst.y;

        return out;
    }
}