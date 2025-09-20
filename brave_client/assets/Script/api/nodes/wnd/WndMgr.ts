import { E_AsyncEvent } from '../../../game/E_AsyncEvent';
import { E_GameClientConfig } from '../../../game/E_GameClientConfig';
import { IAsync } from '../../event/IAsync';
import { ApiUtils } from '../../utils/ApiUtils';
import { LabelUtils } from '../label/LabelUtils';
import { MyImage } from '../MyImage';
import { MyNode } from '../MyNode';
import { NodeUtils } from '../utils/NodeUtils';
import { E_WndPriority, Wnd } from './Wnd';


/**回调类型 */
export type EachWndCb = (wnd: Wnd, priority: number, index: number) => boolean;

/**
 * 窗体管理器
 */
export abstract class WndMgr {

    /**是否可见 */
    public static isStageVisible = true;
    /**设计宽度 */
    public static designWidth = 0;
    /**设计高度 */
    public static designHeight = 0;

    /**舞台 */
    private static stage: cc.Node = null;
    /**最基础层 */
    private static wndBaseLayer: MyNode = null;
    /**最上层 */
    private static wndTopLayer: MyNode = null;
    /**遮罩层 */
    private static wndMaskLayer: MyNode = null;
    /**按键事件吞噬层 */
    private static swallowTouchEventLayer: MyNode = null;
    /**窗体堆栈 */
    private static wndStacks: Wnd[][] = null;
    /**遮罩颜色 */
    private static wndMaskColor = 0;
    /**窗体注册ID */
    private static registerIndex = 1;

    /**触摸位置 */
    private static touchWorldPosition = cc.v2();


    /**添加窗体 */
    private static addWindows(wnd: Wnd): void {
        const stack = this.wndStacks;

        //如果当前没有其他页面，清空缓存图
        if ((window && window.jsb) || ApiUtils.Released) {
            let haveWnd = false;
            for (let i = stack.length - 1; i >= 0; i--) {
                if (stack[i] && stack[i].length > 0) {
                    haveWnd = true;
                    break;
                }
            }
            if (!haveWnd) {
                cc.dynamicAtlasManager.reset();
                LabelUtils.clearCharCache();
            }
        }

        //压入窗体
        const priority = wnd.getWndPriority();
        const wnds = stack[priority];
        if (wnds) {
            wnds.push(wnd);
        }
        else {
            wnd.destroy();
            console.error('unknown wnd priority!');
        }
    }


    /**
     * 关闭窗体
     * @param closeWndOrClass 
     * @param notUpdate 
     */
    public static close(
        closeWndOrClass: Wnd | (typeof Wnd),
        notUpdate = false
    ): void {

        const isClass = typeof (closeWndOrClass) === 'function';
        let selPriority = 0;
        let selIdx = 0;
        let selWnd: Wnd = null;

        this.forearchWindows((wnd: Wnd, priority: number, index: number) => {
            if (wnd === closeWndOrClass
                || (isClass && wnd instanceof (closeWndOrClass as any))) {
                selWnd = wnd;
                selIdx = index;
                selPriority = priority;
                return true;
            }
            else {
                return false;
            }
        });

        if (selWnd) {
            this.wndStacks[selPriority].splice(selIdx, 1);
            selWnd.destroy();
            if (!notUpdate) {
                this.update(selWnd.isResetOtherWndFocus());
            }
        }
    }


    /**
     * 压入窗体
     * @param wndClass 
     * @param args 
     */
    public static push(wndClass: any, ...args: any[]): Wnd {
        let wnd = this.getWindowsByClass(wndClass);
        if (wnd
            && wnd.isSingle()
            && !this.popTo(wnd, wnd.getWndPriority())) {
            return wnd;                         //窗体存在
        }

        wnd = new wndClass();
        wnd.setWndPriority(wnd.getWndPriority());
        this.addWindows(wnd);

        wnd.preInit.apply(wnd, args);
        this.update(wnd.isResetOtherWndFocus());

        return wnd;
    }

    /**弹出指定优先级的最上层窗体 */
    public static pop(priority?: number): Wnd | null {
        const wndStacks = this.wndStacks;
        let wnds: Wnd[];

        if (priority === undefined
            || priority === null
            || priority < 0) {
            for (let p = E_WndPriority.Count - 1; p >= 0; --p) {
                wnds = wndStacks[p];
                if (wnds.length > 0) {
                    priority = p;
                    break;
                }
            }
        }

        if (priority >= 0) {
            wnds = wndStacks[priority];
            if (wnds && wnds.length > 0) {
                const wnd = wnds[wnds.length - 1];
                wnd.close();
                return wnd;
            }
        }

        return null;
    }


    /**
     * 保留到指定窗体，在下面的都删除
     * @param lastKeepWnd 窗体实例或者窗体类
     */
    public static keepTo(lastKeepWnd: any): void {
        const isClass = typeof (lastKeepWnd) === 'function';
        const stack = this.wndStacks;
        let finded = false;
        while (!finded && this.isWindowsInStack(lastKeepWnd)) {
            for (let priority = 0, plen = E_WndPriority.Count; priority < plen; priority++) {
                const wnds = stack[priority];
                if (wnds.length === 0) {
                    continue;
                }
                const wnd = wnds[0];
                if ((!isClass && wnd === lastKeepWnd)
                    || (isClass && (wnd instanceof lastKeepWnd))) {
                    finded = true;
                }
                else {
                    wnd.close(true);
                }
                break;
            }
        }
        this.update(false);
    }


    /**
     * 弹出到指定窗体
     * @param popWnd 
     * @param stopPriority 
     */
    public static popTo(popWnd: Wnd, stopPriority?: number): boolean {
        let wndPriority = -1;
        this.forearchWindows((wnd: Wnd, priority: number) => {
            if (wnd === popWnd) {
                wndPriority = priority;
                return true;
            }
            return false;
        });

        //没找到窗体
        if (wndPriority < 0) {
            return false;
        }

        const wndStacks = this.wndStacks;

        //关闭指定等级的窗体
        if (stopPriority !== undefined
            && stopPriority !== null) {
            for (let i = stopPriority; i > wndPriority; --i) {
                const stack = wndStacks[i];
                let stackIdx = stack.length - 1;
                while (stackIdx >= 0) {
                    stack[stackIdx].close(true);
                    stackIdx = stack.length - 1;
                }
            }
        }

        //当前优先级，直接弹出到指定窗体
        const stack = wndStacks[wndPriority];
        let stackIdx = stack.length - 1;

        while (stackIdx >= 0) {
            if (popWnd === stack[stackIdx]) {
                break;
            }

            //窗体是否已关闭（有部分窗体会关联关闭）
            let closeComplete = true;
            for (let i = stackIdx - 1; i >= 0; i--) {
                if (popWnd === stack[i]) {
                    closeComplete = false;
                    break;
                }
            }
            if (closeComplete) {
                break;
            }

            //关闭在它上面的窗体
            stack[stackIdx].close(true);
            stackIdx = stack.length - 1;
        }

        if (popWnd.pushNeedReload()) {
            popWnd.close();
            return true;
        }
        else {
            this.update(true);
            return false;
        }
    }


    /**
     * 清空窗体
     * @param prioritys 优先级
     * @param isReverse 反选，代表指定优先级保留
     * @param excepts 例外
     */
    public static clear(
        prioritys?: any,
        isReverse?: boolean,
        excepts?: any[]
    ): void {

        if (prioritys !== undefined
            && prioritys !== null) {
            const wndStacks = this.wndStacks;
            let stack: Wnd[];
            let priority: number;

            if (typeof (prioritys) === "number") {
                prioritys = [prioritys];
            }

            //反选，代表指定优先级保留
            if (isReverse) {
                const ps = prioritys;
                prioritys = [];
                for (priority = E_WndPriority.Count - 1; priority >= 0; priority--) {
                    let needDel = true;
                    for (let i = ps.length - 1; i >= 0; --i) {
                        if (priority === ps[i]) {
                            needDel = false;
                            break;
                        }
                    }
                    if (needDel) {
                        prioritys.push(priority);
                    }
                }
            }

            //将选中的所有优先级释放
            for (let priorityIdx = prioritys.length - 1; priorityIdx >= 0; --priorityIdx) {
                priority = prioritys[priorityIdx];
                stack = wndStacks[priority];
                for (let wndIdx = stack.length - 1; wndIdx >= 0; wndIdx--) {
                    const wnd = stack[wndIdx];
                    let needPop = true;
                    if (excepts) {
                        for (let exceptIdx = excepts.length - 1; exceptIdx >= 0; exceptIdx--) {
                            if (wnd === excepts[exceptIdx]
                                || wnd instanceof excepts[exceptIdx]) {
                                needPop = false;
                                break;
                            }
                        }
                    }
                    if (needPop) {
                        wnd.close();
                    }
                }
            }
        }
        else {
            //无指定优先级，全部释放
            for (let i = 0; i < E_WndPriority.Count; i++) {
                this.clear(i, isReverse, excepts);
            }
            // ResCleaner.clean();
        }
    }


    /**
     * 通过类寻找窗体
     * @param wndClass 
     */
    public static getWindowsByClass(wndClass: any): Wnd | null {
        let selWnd: Wnd = null;
        this.forearchWindows((wnd: Wnd) => {
            if (wnd instanceof wndClass) {
                selWnd = wnd;
                return true;
            }
            return false;
        });
        return selWnd;
    }


    /**
     * 窗体在列表中
     * @param selWnd Wnd or WndClass
     * @returns 
     */
    public static isWindowsInStack(selWnd: any): boolean {
        const isClass = typeof (selWnd) === 'function';
        let finded = false;
        this.forearchWindows((wnd: Wnd) => {
            if ((!isClass && wnd === selWnd)
                || (isClass && (wnd instanceof selWnd))) {
                finded = true;
                return true;
            }
            return false;
        });
        return finded;
    }


    /**
     * 窗体在忽略列表
     * @param wnd 
     * @param unCareWnds 
     * @param unCareFunc 
     */
    private static isWndIgnore(wnd: Wnd, ignoreWnds?: any[], ignoreCheck?: (wnd: Wnd) => boolean): boolean {
        if (ignoreWnds) {
            for (let i = ignoreWnds.length - 1; i >= 0; i--) {
                const ignore = ignoreWnds[i];
                if (wnd === ignore
                    || (wnd instanceof ignore)) {
                    return true;
                }
            }
        }

        if (ignoreCheck && ignoreCheck(wnd)) {
            return true;
        }

        return false;
    }


    /**
     * 是否在栈顶
     * @param wndClass 
     * @param priority 
     * @param ignoreWnds 
     * @param ignoreCheck 
     */
    public static isInTop(wndClass: any, priority?: E_WndPriority, ignoreWnds?: any[], ignoreCheck?: (wnd: Wnd) => boolean): boolean {
        const stack = this.wndStacks;
        if (priority === undefined || priority === null) {
            for (let priorityIdx = stack.length - 1; priorityIdx >= 0; priorityIdx--) {
                const wnds = stack[priorityIdx];
                if (!wnds) {
                    continue;
                }
                for (let wndIdx = wnds.length - 1; wndIdx >= 0; wndIdx--) {
                    if (!this.isWndIgnore(wnds[wndIdx], ignoreWnds, ignoreCheck)) {
                        priority = priorityIdx;
                        break;
                    }
                }
                if (priority !== undefined && priority !== null) {
                    break;
                }
            }
            if (priority === undefined || priority === null) {
                return false;
            }
        }

        const wnds = stack[priority];
        if (wnds) {
            for (let i = wnds.length - 1; i >= 0; i--) {
                const wnd = wnds[i];
                if (wnd === wndClass || (wnd instanceof wndClass)) {
                    return true;
                }
                if (!this.isWndIgnore(wnd, ignoreWnds, ignoreCheck)) {
                    return false;
                }
            }
        }

        return false;
    }


    /**
     * 获取当前打开里面最上层的窗体
     * @param classs 
     */
    public static getStackTopInstanceClass(classs: any[]): Wnd | null {
        if (classs && classs.length > 0) {
            const stack = this.wndStacks;
            for (let stackIdx = stack.length - 1; stackIdx >= 0; stackIdx--) {
                const wnds = stack[stackIdx];
                for (let wndIdx = wnds.length - 1; wndIdx >= 0; wndIdx--) {
                    const wnd = wnds[wndIdx];
                    for (let clsIdx = classs.length - 1; clsIdx >= 0; clsIdx--) {
                        if (wnd instanceof classs[clsIdx]) {
                            return wnd;
                        }
                    }
                }
            }
        }
        return null;
    }


    /**
     * 优先级上是否有打开的窗体
     * @param priority 
     */
    public static priorityHasWnds(priority: E_WndPriority): boolean {
        const wnds = this.wndStacks[priority];
        if (!wnds || wnds.length === 0) {
            return false;
        }
        return true
    }


    /**
     * 更新
     * @param isResetFocus 
     */
    public static update(isResetFocus: boolean): void {
        this.updateVisible();
        this.updateTouch();
        this.updateForcus(isResetFocus);
        this.updateMask();
        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.WndUpdate));
    }


    /**
     * 更新层级
     * @param wnd 
     * @param priorty 
     */
    public static updatePriority(wnd: Wnd, priorty: E_WndPriority): void {
        const stack = this.wndStacks;
        const oldp = wnd.getWndPriority();
        const wnds = stack[oldp];
        let finded = false;

        for (let i = wnds.length - 1; i >= 0; i--) {
            if (wnds[i] === wnd) {
                wnds.splice(i, 1);
                finded = true;
                break;
            }
        }

        if (finded) {
            stack[priorty].push(wnd);
        }
    }


    /**更新遮罩层 */
    public static updateMask(): void {
        //更新显示顺序
        this.updateWindowsOrder();

        const mask = this.wndMaskLayer;
        mask.visible = false;

        if (!this.isStageVisible) {
            return;
        }

        this.forearchWindows((wnd: Wnd, priority: number, index: number) => {
            if (wnd.isFullScreen()) {
                return true;
            }
            if (!wnd.visible || !wnd.isAutoMask()) {
                return false;
            }

            let need = index > 0;
            if (!need) {
                const stack = this.wndStacks;
                for (let i = 0; i < priority; i++) {
                    if (stack[i].length > 0) {
                        need = true;
                        break;
                    }
                }
            }
            if (need) {
                this.rebuildMaskLayer(wnd.getAutoMaskColor(), wnd.getAutoMaskAlpha());
                mask.zIndex = this.getZOrderIndex(priority, index) - 2;
                mask.visible = true;
            }
            return true;
        });
    }


    /**
     * 更新触摸层
     */
    public static updateTouch(): void {
        const layer = this.swallowTouchEventLayer;
        if (!layer) {
            return;
        }
        layer.active = false;
        if (this.isStageVisible) {
            this.forearchWindows((wnd: Wnd, priority: number, index: number) => {
                if (wnd.visible && wnd.isSwallowTouchEvent()) {
                    layer.active = true;
                    layer.zIndex = this.getZOrderIndex(priority, index) - 1;
                    return true;
                }
                return false;
            });
        }
    }


    /**
     * 更新焦点
     * @param isResetFocus 
     */
    public static updateForcus(isResetFocus: boolean): void {
        if (!this.isStageVisible) {
            return;
        }
        if (isResetFocus === false) {
            this.forearchWindows((wnd: Wnd) => {
                if (!wnd.isHaveFocus()) {
                    wnd.takeFocus();
                }
                return true;
            });
            return;
        }

        let isHaveFocus = true;
        this.forearchWindows((wnd: Wnd) => {
            if (wnd.isHaveFocus() != isHaveFocus) {
                if (isHaveFocus) {
                    wnd.takeFocus();
                }
                else {
                    wnd.lostFocus();
                }
            }
            if (isHaveFocus && wnd.isSwallowTouchEvent()) {
                isHaveFocus = false;
            }
            return false;
        });
    }


    /**
     * 更新可见性
     */
    public static updateVisible(): void {
        let visibleCount = 0;
        let visible = this.isStageVisible;
        this.forearchWindows((wnd: Wnd) => {
            const v = visible && wnd.isWndVisible();
            if (v) {
                if (wnd.isFullScreen()) {
                    visible = false;
                    wnd.visible = true;
                }
                else {
                    visibleCount++;
                    wnd.visible = visibleCount < E_GameClientConfig.WndUnVisibleCount;
                }
            }
            else {
                wnd.visible = false;
            }
            return false;
        });
    }


    /**
     * 更新显示顺序
     */
    private static updateWindowsOrder(): void {
        this.forearchWindows((wnd: Wnd, priority: number, index: number) => {
            wnd.zIndex = this.getZOrderIndex(priority, index);
            return false;
        });
    }


    /**轮询各个窗体 */
    public static forearchWindows(callback: EachWndCb): void {
        const stack = this.wndStacks;
        for (let priority = E_WndPriority.Count - 1; priority >= 0; priority--) {
            const wnds = stack[priority];
            for (let wndIdx = wnds.length - 1; wndIdx >= 0; wndIdx--) {
                if (callback(wnds[wndIdx], priority, wndIdx)) {
                    return;
                }
            }
        }
    }

    /**获取窗体堆栈 */
    public static getWndStacks(): Wnd[][] {
        const stack = this.wndStacks;
        return stack;
    }


    /**窗体索引 */
    public static getZOrderIndex(priority: number, index: number): number {
        return priority * 1000 + index * 5;
    }


    /**遮罩颜色 */
    public static getMaskColor(): number {
        return this.wndMaskColor;
    }


    /**初始化 */
    public static init(stage: cc.Node): void {
        this.stage = stage;

        const baseLayer = this.wndBaseLayer = new MyImage();
        baseLayer.zIndex = 1;
        stage.addChild(baseLayer);
        NodeUtils.addDefaultWidget(baseLayer);

        const topLayer = this.wndTopLayer = new MyImage();
        topLayer.zIndex = 99;
        stage.addChild(topLayer);
        NodeUtils.addDefaultWidget(topLayer);

        //按键阻挡
        const layer = this.swallowTouchEventLayer = new MyNode();
        baseLayer.addChild(layer);
        NodeUtils.addDefaultWidget(layer);
        layer.addComponent(cc.BlockInputEvents);

        const lis = this.mouseEventListener;

        //通用平台
        layer.on(cc.Node.EventType.TOUCH_START, lis, this);
        layer.on(cc.Node.EventType.TOUCH_END, lis, this);
        layer.on(cc.Node.EventType.TOUCH_MOVE, lis, this);
        layer.on(cc.Node.EventType.TOUCH_CANCEL, lis, this);

        //PC平台
        layer.on(cc.Node.EventType.MOUSE_DOWN, lis, this);
        layer.on(cc.Node.EventType.MOUSE_MOVE, lis, this);
        layer.on(cc.Node.EventType.MOUSE_UP, lis, this);
        layer.on(cc.Node.EventType.MOUSE_ENTER, lis, this);
        layer.on(cc.Node.EventType.MOUSE_LEAVE, lis, this);
        layer.on(cc.Node.EventType.MOUSE_WHEEL, lis, this);

        //窗体堆栈
        const stack = this.wndStacks = [];
        for (let i = E_WndPriority.Count - 1; i >= 0; i--) {
            stack[i] = [];
        }

        this.rebuildMaskLayer(0);

        //监听窗体大小变化
        this.autoFitScreen();
        cc.view.setResizeCallback(() => {
            this.autoFitScreen();
        });
    }


    /**当前合适的大小 */
    private static autoFitScreen(): void {
        const canvas = cc.Canvas.instance;
        const sw = cc.visibleRect.width;
        const sh = cc.visibleRect.height;

        // if (canvas.fitWidth || canvas.fitHeight) {
        //     console.log('screen size:', sw, sh);
        //     return;
        // }

        let dw = this.designWidth;
        let dh = this.designHeight;
        const isVertical = dw < dh;
        const isRotate = isVertical ? (sw > sh) : (sw < sh);

        if (isRotate) {
            const t = dw;
            dw = dh;
            dh = t;
        }

        if (sw * dh !== sh * dw) {
            if ((sw / sh) >= (dw / dh)) {
                dw = sw * (dh / sh);
            }
            else {
                dh = sh * (dw / sw);
            }
        }

        dw = Math.floor(dw);
        dh = Math.floor(dh);

        canvas.designResolution = cc.size(dw, dh);
        canvas.fitWidth = true;
        canvas.fitHeight = true;

        console.log('screen size:', dw, dh);
    }


    /**按键事件 */
    private static mouseEventListener(e: cc.Event.EventTouch): void {
        //转到世界坐标
        const wp = this.touchWorldPosition;
        wp.x = e.getLocationX() - this.getScreenWidth() / 2;
        wp.y = e.getLocationY() - this.getScreenHeight() / 2;
        this.swallowTouchEventLayer.convertToWorldSpaceAR(wp, wp);

        //广播
        switch (e.type) {
            case cc.Node.EventType.TOUCH_START:
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.MouseDown), wp);
                break;

            case cc.Node.EventType.TOUCH_MOVE:
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.MouseMove), wp);
                break;

            case cc.Node.EventType.TOUCH_END:
            case cc.Node.EventType.TOUCH_CANCEL:
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.MouseUp), wp);
                break;
        }
    }


    /**
     * 遮罩层
     * @param color 
     * @param alpha 
     */
    private static rebuildMaskLayer(color: number, alpha = 0.68): void {
        let layer = this.wndMaskLayer;

        if (!layer) {
            layer = this.wndMaskLayer = new MyImage();
            this.wndBaseLayer.addChild(layer);
            layer.addComponent(cc.Graphics);
            NodeUtils.addDefaultWidget(layer);
            layer.anchorX = layer.anchorY = 0;
        }

        layer.opacity = 0xff;

        const graphic = layer.getComponent(cc.Graphics);
        if (graphic) {
            graphic.clear();
            graphic.fillColor = ApiUtils.rgba(color);
            graphic.fillColor.setA(255 * alpha);
            graphic.fillRect(0, 0, this.getScreenWidth() + 1, this.getScreenHeight() + 1);
        }
    }


    /**
     * 窗体最底层
     */
    public static getBaseLayer(): MyNode {
        return this.wndBaseLayer;
    }

    /**
     * 窗体最顶层
     */
    public static getTopLayer(): MyNode {
        return this.wndTopLayer;
    }

    /**按键截止层 */
    public static getSwallowTouchEventLayer(): MyNode {
        return this.swallowTouchEventLayer;
    }

    /**
     * 屏幕宽
     */
    public static getScreenWidth(): number {
        return this.stage.width;
    }

    /**
     * 屏幕高
     * @returns 
     */
    public static getScreenHeight(): number {
        return this.stage.height;
    }


    /**
     * 注册
     * @param wndClass 
     * @param priority 
     */
    public static register(wndClass: any, priority?: E_WndPriority): void {
        if (wndClass.wndRegisterID) {
            return;
        }
        wndClass.wndPriority = priority || E_WndPriority.NORMAL;
        wndClass.wndRegisterID = this.registerIndex++;
    }
}