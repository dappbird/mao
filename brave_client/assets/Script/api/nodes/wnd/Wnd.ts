import { E_AsyncEvent } from '../../../game/E_AsyncEvent';
import { IAsync } from '../../event/IAsync';
import { ApiUtils } from '../../utils/ApiUtils';
import { MyNode } from '../MyNode';
import { NodeUtils } from '../utils/NodeUtils';
import { WndMgr } from './WndMgr';

/**窗体优先级 */
export const enum E_WndPriority {
    /**常规*/
    NORMAL,
    /**全局提示*/
    GLOBAL,
    /**载入*/
    LOADING,
    /**新手引导 */
    PlayerGuide,
    /**个数*/
    Count
}

/**窗体不可见类型 */
export const enum E_WndInvisibleType {
    /**一直可见*/
    None,
    /**同层级*/
    SamePriority,
    /**载入之前 */
    UnderLoading,
    /**所有*/
    Any,
    /**个数*/
    Count
}


/**窗体 */
export abstract class Wnd extends MyNode {
    /**窗体打开次数统计 */
    private static WND_OPEN_INDEX = 0;

    /**屏幕宽 */
    protected sw = 0;
    /**屏幕高 */
    protected sh = 0;

    /**窗体唯一性 */
    protected wndSingle = true;
    /**全屏 */
    protected fullScreen = false;
    /**是否可见 */
    protected wndVisible = true;
    /**自动半透明遮罩 */
    protected wndAutoMask = true;
    /**遮罩颜色 */
    protected wndAutoMaskColor = 0;
    /**遮罩透明度 */
    protected wndAutoMaskAlpha = 0.54;
    /**按键隔离 */
    protected wndSwallowTouchEvent = true;
    /**区域外点击关闭 */
    protected wndCloseWithOutsideTouch = false;
    /**当前拥有焦点 */
    protected wndHaveFocus = false;
    /**重置其他的焦点得失 */
    protected wndResetOtherWndFocus = true;
    /**被其他窗体覆盖时不可见 */
    protected wndInvisibleType = E_WndInvisibleType.None;

    /**窗体优先级(由管理器自动添加) */
    protected wndPriority = 0;
    /**区域外点击关闭层(由管理器自动添加) */
    protected wndCloseWithOutsideTouchLayer: MyNode;
    /**窗体打开序号 */
    protected wndOpenIndex: number;

    /**窗体类 */
    protected constructor() {
        super();
        this.wndOpenIndex = Wnd.WND_OPEN_INDEX++;
        this.sw = WndMgr.getScreenWidth();
        this.sh = WndMgr.getScreenHeight();
        WndMgr.getBaseLayer().addChild(this);
        NodeUtils.addDefaultWidget(this);
    }

    /**打开窗体 */
    public abstract init(...args: any[]): void;

    /**加载资源前的默认初始化 */
    public preInit(...args: any[]): void {
        if (ApiUtils.Released) {
            try {
                this.init.apply(this, args);
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.WndOpenComplete), this, true);
            }
            catch (e) {
                console.error('windows open error:', args);
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.WndOpenComplete), this, false);
            }
        }
        else {
            this.init.apply(this, args);
            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.WndOpenComplete), this, true);
        }
    }

    /**是否窗体唯一 */
    public isSingle(): boolean {
        return this.wndSingle;
    }

    /**是否全屏 */
    public isFullScreen(): boolean {
        return this.fullScreen;
    }

    /**获得焦点 */
    public takeFocus(): void {
        this.wndHaveFocus = true;
        if (!this.wndCloseWithOutsideTouch) {
            return;
        }

        let layer = this.wndCloseWithOutsideTouchLayer;
        if (layer) {
            layer.visible = true;
            return;
        }

        layer = this.wndCloseWithOutsideTouchLayer = new MyNode();
        this.addChildAtOrder(layer, 0);
        NodeUtils.addDefaultWidget(layer);
        layer.on(cc.Node.EventType.TOUCH_START, (event: cc.Event.EventTouch) => {
            const p = event.getLocation();
            if (!(this as Wnd).isPointInside(p.x, p.y)) {
                this.close();
            }
        }, this);
    }

    /**失去焦点 */
    public lostFocus(): void {
        this.wndHaveFocus = false;
        if (this.wndCloseWithOutsideTouchLayer) {
            this.wndCloseWithOutsideTouchLayer.visible = false;
        }
    }

    /**是否拥有焦点 */
    public isHaveFocus(): boolean {
        return this.wndHaveFocus;
    }

    /**重置其他的焦点得失 */
    public isResetOtherWndFocus(): boolean {
        return this.wndResetOtherWndFocus;
    }

    /**设置自动遮罩 */
    public setAutoMask(autoMask: boolean): void {
        if (this.wndAutoMask !== autoMask) {
            this.wndAutoMask = autoMask;
            WndMgr.updateMask();
        }
    }

    /**是否自动遮罩 */
    public isAutoMask(): boolean {
        return this.wndAutoMask;
    }

    /**设置默认遮罩颜色 */
    public setAutoMaskColor(color: number): void {
        this.wndAutoMaskColor = color;
        if (this.wndAutoMask) {
            WndMgr.updateMask();
        }
    }

    /**获取遮罩颜色 */
    public getAutoMaskColor(): number {
        return this.wndAutoMaskColor;
    }

    /**获取遮罩透明度 */
    public getAutoMaskAlpha(): number {
        return this.wndAutoMaskAlpha;
    }

    /**自动屏蔽底层按键响应 */
    public isSwallowTouchEvent(): boolean {
        return this.wndSwallowTouchEvent;
    }

    /**点击窗体外是否关闭窗体 */
    public isCloseWithOutsideTouch(): boolean {
        return this.wndCloseWithOutsideTouch;
    }

    /**点是否在窗体范围内 */
    public isPointInside(x: number, y: number): boolean {
        return x >= 0 && y >= 0;
    }

    /**销毁 */
    public destroy(): boolean {
        if (WndMgr.isWindowsInStack(this)) {
            this.close();
        }
        else {
            return super.destroy();
        }
    }

    /**关闭窗体 */
    public close(notUpdate?: boolean): void {
        //自动关闭按钮层
        const layer = this.wndCloseWithOutsideTouchLayer;
        if (layer) {
            layer.destroy();
            this.wndCloseWithOutsideTouchLayer = undefined;
        }
        //关闭自身
        WndMgr.close(this, notUpdate);
        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.WndCloseComplete), this);
    }

    /**页面存在，被调用显示时是否需要重新载入 */
    public pushNeedReload(): boolean {
        return false;
    }

    /**设置窗体优先级 */
    public setWndPriority(priority: E_WndPriority): void {
        if (this.wndPriority !== priority) {
            WndMgr.updatePriority(this, priority);
            this.wndPriority = priority;
        }
    }

    /**获取窗体优先级 */
    public getWndPriority(): number {
        return this.wndPriority;
    }

    /**设置可见性 */
    public setWndVisible(v: boolean): void {
        if (this.wndVisible !== v) {
            this.wndVisible = v;
            WndMgr.updateVisible();
        }
    }

    /**界面是否可见 */
    public isWndVisible(): boolean {
        if (!this.wndVisible) {
            return false;
        }
        //特殊不可见
        switch (this.wndInvisibleType) {
            case E_WndInvisibleType.SamePriority:
                if (!WndMgr.isInTop(this, this.wndPriority)) {
                    return false;
                }
                break;

            case E_WndInvisibleType.UnderLoading:
                if (!WndMgr.isInTop(this, E_WndPriority.LOADING - 1)) {
                    return false;
                }
                break;

            case E_WndInvisibleType.Any:
                if (!WndMgr.isInTop(this)) {
                    return false;
                }
                break;

            default:
                break;
        }

        return true;
    }

    /**打开窗体 */
    public static open(...args): Wnd {
        WndMgr.register(this, E_WndPriority.NORMAL);
        args.splice(0, 0, this);
        return WndMgr.push.apply(WndMgr, args);
    }
}