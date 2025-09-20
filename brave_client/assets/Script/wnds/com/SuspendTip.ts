import { Loader } from "../../api/io/Loader";
import { MathUtils } from "../../api/math/MathUtils";
import { MyImage } from '../../api/nodes/MyImage';
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { E_WndPriority } from "../../api/nodes/wnd/Wnd";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { Tween } from "../../api/tween/Tween";
import { Handler } from "../../api/utils/handler/Handler";
import { ColorUtils } from "../../utils/ColorUtils";

/**悬浮显示框 */
export class SuspendTip extends MyImage {

    /**提示语 */
    protected html: string;

    /**悬浮提示框 */
    private constructor(html: string, color?: number, fontSize?: number) {
        super();
        this.html = html;
        this.zIndex = WndMgr.getZOrderIndex(E_WndPriority.GLOBAL, 10);
        WndMgr.getBaseLayer().addChild(this);

        const sw = WndMgr.getScreenWidth();
        const sh = WndMgr.getScreenHeight();

        this.width = sw;
        this.height = sh;

        //默认参数
        fontSize = fontSize || 28;
        color = color === undefined ? 0xffffff : color;

        Loader.loadRes('prefabs/ui/com/suspend_tip', cc.Prefab, (_, assets: cc.Prefab) => {
            if (!assets) {
                console.log(html);
                return;
            }

            const node = NodeUtils.instantiate(assets);
            node.zIndex = 1;
            this.addChild(node);

            const rt = NodeUtils.getChildByName(node, 'tip_content').getComponent(cc.RichText);
            rt.node.color = ColorUtils.rgba(color);
            rt.fontSize = fontSize;
            rt.lineHeight = fontSize + MathUtils.clamp(Math.floor(fontSize / 10), 3, 6);
            rt.maxWidth = node.width - 50;
            rt.string = html;
        });

        this.alpha = SuspendTip.DEFAULT_ALPHA;
        this.pos(0, sh * 0.118);
    }

    /**释放 */
    public destroy(): boolean {
        const idx = SuspendTip.allTips.indexOf(this);
        if (idx >= 0) {
            SuspendTip.allTips.splice(idx, 1);
        }
        return super.destroy();
    }

    /**所有提示框 */
    private static allTips: SuspendTip[] = [];
    /**默认透明度 */
    private static readonly DEFAULT_ALPHA = 1;// 0.618;

    /**添加悬浮提示框 */
    public static add(html: string, time?: number, complete?: Handler, color?: number, fontSize?: number): void {
        if (!html) {
            return;
        }

        if (typeof (html) !== 'string') {
            html = html + '';
        }

        //去重
        let tip: SuspendTip = null;
        for (let i = this.allTips.length - 1; i >= 0; i--) {
            if (html === this.allTips[i].html) {
                tip = this.allTips[i];
                this.allTips.splice(i, 1);
                break;
            }
        }
        if (!tip) {
            tip = new SuspendTip(html, color, fontSize);
        }
        else {
            Tween.clearAll(tip);
            ITimer.clearAll(tip);
            tip.alpha = SuspendTip.DEFAULT_ALPHA;
        }
        this.allTips.push(tip);

        //渐隐
        ITimer.once(time || 1680, tip, () => {
            Tween.to(tip, { alpha: 0 }, 800);
            ITimer.once(800, tip, () => {
                tip.destroy();
                if (this.allTips.length <= 1) {
                    ITimer.clear(this, this.resetPosition);
                }
                if (complete) {
                    complete.runWith(complete.args);
                }
            });
        });

        //启动排队
        if (this.allTips.length === 2) {
            ITimer.frameLoop(1, this, this.resetPosition);
        }
    }


    /**
     * 重置位置
     */
    protected static resetPosition(): void {
        const list = this.allTips;
        const dy = 6;
        let y = 128;

        for (let i = list.length - 1; i >= 0; i--) {
            const ch = list[i].children[0];
            if (!ch) {
                continue;
            }
            const h = ch.height;
            let ty = 0;
            if (i === list.length - 1) {
                ty = y;
                y += h / 2;
            }
            else {
                ty = y + h / 2 + dy;
                y += h + dy;
            }
            list[i].y = list[i].y + 0.2 * (ty - list[i].y);
        }
    }


    /**清除所有提示 */
    public static clearAll(): void {
        if (this.allTips) {
            for (let i = this.allTips.length - 1; i >= 0; i--) {
                this.allTips[i].destroy();
            }
            this.allTips.length = 0;
        }
        ITimer.clear(this, this.resetPosition);
    }
}