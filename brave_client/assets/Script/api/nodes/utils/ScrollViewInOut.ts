import { TouchEventCtrl } from "./TouchEventCtrl";

/**滚动通用工具-内外滚动 */
export abstract class ScrollViewInOut {

    /**
     * 移除
     * @param innerNode 
     */
    public static removeFromOutter(innerNode: cc.Node): void {
        if (!innerNode) {
            return;
        }

        const sv = innerNode.getComponent(cc.ScrollView) || innerNode.getComponentInChildren(cc.ScrollView);
        if (!sv || !(sv as any).m_OuterScrollView) {
            return;
        }

        const list: cc.ScrollView[] = (sv as any).m_OuterScrollView.m_InnerScrollViews;
        if (!list || 0 >= list.length) {
            return;
        }

        const idx = list.indexOf(sv);
        if (idx >= 0) {
            list.splice(idx, 1);
        }
    }


    /**
    * 设置内外滚动
    * @param innerSV 
    * @param outerSV 
    */
    public static setOuterScrollView(innerSV: cc.ScrollView, outerSV: cc.ScrollView): void {
        if (!innerSV || !outerSV) {
            return;
        }

        const inner: any = innerSV;
        const outer: any = outerSV;
        if (outer._hasNestedViewGroup !== this._hasNestedViewGroupOutter) {
            outer.m_InnerScrollViews = [];
            outer._hasNestedViewGroup = this._hasNestedViewGroupOutter;
            outer._onTouchBegan = this._onTouchBeganOutter;
            outer._onTouchMoved = this._onTouchMovedOutter;
        }

        //添加内部滚动到外部关联
        {
            const list: cc.ScrollView[] = outer.m_InnerScrollViews;
            const idx = list.indexOf(inner);
            if (idx === -1) {
                list.push(inner);
            }
        }

        //内部滚动更改
        if (inner.m_OuterScrollView !== outerSV) {
            if (inner.m_OuterScrollView) {
                const list: cc.ScrollView[] = inner.m_OuterScrollView.m_InnerScrollViews;
                const idx = list.indexOf(inner);
                if (idx >= 0) {
                    list.splice(idx, 1);
                }
            }
            inner.m_OuterScrollView = outerSV;
        }

        if (inner._onTouchMoved !== this._onTouchMoveInner) {
            inner._onTouchMoved = this._onTouchMoveInner;
        }

        //过滤事件，防止自调用异常
        TouchEventCtrl.setSelfDoDispatchEvent();
    }


    /**
     * 检查实际与计划方向的一致性
     * @param outter 
     * @param inner 
     * @returns 
     */
    private static isDifferentBetweenSettingAndPlan(outter: any, inner: cc.ScrollView): boolean {
        if (outter.m_PlanDir === 0) {
            return false;
        }
        if (outter.m_PlanDir === 1 && inner.horizontal) {
            return false;
        }
        if (outter.m_PlanDir === -1 && inner.vertical) {
            return false;
        }
        return true;
    }


    /**
    * 是否为子物体
    * @param child 
    * @param undeterminedParent 
    * @returns 
    */
    private static isHisChild(child: any, undeterminedParent: any): boolean {
        if (child === undeterminedParent) {
            return true;
        }
        if (child.parent) {
            if (child.parent === undeterminedParent) {
                return true;
            }
            else {
                return this.isHisChild(child.parent, undeterminedParent);
            }
        }
        return false;
    }


    /**
    * 查找正在滚动的内部列表
    * @param target 
    * @returns 
    */
    private static findScrollingInnerScrollView(outer: any, target: any): cc.ScrollView {
        const list: cc.ScrollView[] = outer.m_InnerScrollViews;
        for (let i = 0, len = list.length; i < len; i++) {
            if (list[i].node.activeInHierarchy
                && this.isHisChild(target, list[i].node)) {
                return list[i];
            }
        }
        return null;
    }


    /**
     * hasNestedViewGroup
     * @param event 
     * @param captureListeners 
     * @returns 
     */
    private static _hasNestedViewGroupOutter(event: any, captureListeners: any): boolean {
        if (event.eventPhase !== cc.Event.CAPTURING_PHASE) return false;
        //不阻止out上onTouch事件执行。
        return false;

        //这个按了里边列表的空白区域会导致不能滚动
        // if (captureListeners) {
        //     const self = this as any;
        //     const selfNode = self.node;

        //     for (let i = 0, len = captureListeners.length; i < len; i++) {
        //         const item = captureListeners[i];
        //         if (!item) {
        //             continue;
        //         }
        //         if (selfNode === item) {
        //             const deltaMove = event.touch.getDelta();
        //             const dx = Math.abs(deltaMove.x);
        //             const dy = Math.abs(deltaMove.y);

        //             if (((self as cc.ScrollView).horizontal && (dy >= dx * 6.8)) 
        //                 || (self as cc.ScrollView).vertical && (dx >= dy * 6.8)) {
        //                 return false;
        //             }

        //             //屏蔽这个判断，回弹效果会消失
        //             if (event.target.getComponent(cc.ViewGroup)) {
        //                 return true;
        //             }
        //         }

        //         if (item.getComponent(cc.ViewGroup)) {
        //             return false;
        //         }
        //     }
        // }

        // return true;
    }


    /**
     * 按下
     * @param event 
     * @param captureListeners 
     * @returns 
     */
    private static _onTouchBeganOutter(event: any, captureListeners: any): void {
        const sv = this as any;
        if (!sv.enabledInHierarchy) return;
        if (sv._hasNestedViewGroup(event, captureListeners)) return;

        //重置计划方向
        sv.m_PlanDir = null;
        sv.m_ScrollingInnerSv = null;

        let touch = event.touch;
        if (sv.content) {
            sv._handlePressLogic(touch);
        }
        sv._touchMoved = false;
        sv._stopPropagationIfTargetIsMe(event);
    }


    /**
     * 移动
     * @param event 
     * @param captureListeners 
     * @returns 
     */
    private static _onTouchMovedOutter(event: any, captureListeners: any): void {
        const outter = this as any;
        if (!outter.enabledInHierarchy) return;
        if (outter._hasNestedViewGroup(event, captureListeners)) return;

        let touch = event.touch;
        let deltaMove = touch.getLocation().sub(touch.getStartLocation());

        //在滑动时, 设置开始时滑动的方向为计划方向
        //为什么在Outer中做这件事？
        //因为Outer的_onTouchMoved比Inner的早执行, 如果在Inner里做, Outer中就得忽略一帧，体验可能会不好。
        if (outter.m_PlanDir === null && deltaMove.mag() > 7) {
            outter.m_PlanDir = 0;
            const inner = outter.m_ScrollingInnerSv = ScrollViewInOut.findScrollingInnerScrollView(outter, event.target);
            if (inner) {
                // outter.m_PlanDir = Math.abs(deltaMove.x) > Math.abs(deltaMove.y) ? 1 : -1;
                const contentSize = inner.content.getContentSize();
                const scrollViewSize = inner.node.getContentSize();
                if ((inner.vertical && (contentSize.height > scrollViewSize.height))
                    || (inner.horizontal && (contentSize.width > scrollViewSize.width))) {
                    outter.m_PlanDir = Math.abs(deltaMove.x) > Math.abs(deltaMove.y) ? 1 : -1;
                }
            }
        }

        if (outter.content) {
            if (!ScrollViewInOut.isDifferentBetweenSettingAndPlan(outter, outter)) {
                outter._handleMoveLogic(touch);
            }
        }
        // Do not prevent touch events in inner nodes
        if (!outter.cancelInnerEvents) {
            return;
        }

        //只取消会捕获事件的直接子物体(如Button)上的事件
        if (outter.m_ScrollingInnerSv) {
            return;
        }

        //FIXME: touch move delta should be calculated by DPI.
        if (deltaMove.mag() > 7) {
            if (!outter._touchMoved && event.target !== outter.node) {
                // Simulate touch cancel for target node
                let cancelEvent = new cc.Event.EventTouch(event.getTouches(), event.bubbles);
                cancelEvent.type = cc.Node.EventType.TOUCH_CANCEL;
                cancelEvent.touch = event.touch;
                (cancelEvent as any).simulate = true;
                event.target.dispatchEvent(cancelEvent);
                outter._touchMoved = true;
            }
        }
        outter._stopPropagationIfTargetIsMe(event);
    }


    /**
     * 内部滚动列表-修改
     * @param event 
     * @param captureListeners 
     * @returns 
     */
    private static _onTouchMoveInner(event: any, captureListeners: any): void {
        const sv = this as any;
        if (!sv.enabledInHierarchy) return;
        if (!sv._hasNestedViewGroup) {
            return;
        }
        if (sv._hasNestedViewGroup(event, captureListeners)) return;

        let touch = event.touch;
        if (sv.content) {
            if (!ScrollViewInOut.isDifferentBetweenSettingAndPlan(sv.m_OuterScrollView, sv)) {
                sv._handleMoveLogic(touch);
            }
        }
        // Do not prevent touch events in inner nodes
        if (!sv.cancelInnerEvents) {
            return;
        }

        let deltaMove = touch.getLocation().sub(touch.getStartLocation());
        //FIXME: touch move delta should be calculated by DPI.
        if (deltaMove.mag() > 7) {
            if (!sv._touchMoved && event.target !== sv.node) {
                // Simulate touch cancel for target node
                let cancelEvent = new cc.Event.EventTouch(event.getTouches(), event.bubbles);
                cancelEvent.type = cc.Node.EventType.TOUCH_CANCEL;
                cancelEvent.touch = event.touch;
                (cancelEvent as any).simulate = true;
                event.target.dispatchEvent(cancelEvent);
                sv._touchMoved = true;
            }
        }
        sv._stopPropagationIfTargetIsMe(event);
    }
}