

import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { Spine } from "../../api/nodes/Spine";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { E_WndPriority } from "../../api/nodes/wnd/Wnd";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { guideTool } from "./guideTool";
import { triggerGuideTool } from "./triggerGuideTool";

/**
 * 触发引导
 */
export class WndTriggerGuide extends PrefabUIWnd {
    /**取消按钮监听 */
    private offBtnEvent = 'offBtnEvent';
    private mask: cc.Node;
    private backGround: cc.Node;
    /**引导信息 */
    private guideList: string[] = null;
    private yindao_quan: cc.Node;
    private guideTextRoot: cc.Node;

    /**初始化 */
    public init(): void {
        this.setAutoMask(false);
        this.setWndPriority(E_WndPriority.PlayerGuide);
        this.wndSwallowTouchEvent = false;
        this.guideList = triggerGuideTool.getCurGuideList();
        this.loadUIPrefab('guide/triggerGuideView');

    }
    /**初始化 */
    protected initPrefabUI(node: cc.Node): void {
        this.yindao_quan = NodeUtils.getChildByName(node, 'yindao_quan');
        this.mask = NodeUtils.getChildByName(node, 'mask');
        this.backGround = NodeUtils.getChildByName(node, 'backGround');
        this.guideTextRoot = NodeUtils.getChildByName(node, 'text_lb_root');
        guideTool.addGuideSpine(this.yindao_quan);
        this.fullView();
        this.showGuide();


        const skipBtn = NodeUtils.getChildByName(node, 'skip_btn');
        Button.addDefaultListener(skipBtn, () => {
            this.compeGuide();
        })
    }

    /**黑色遮罩自适应 */
    private fullView() {
        const sw = cc.visibleRect.width;
        const sh = cc.visibleRect.height;
        this.backGround.width = sw;
        this.backGround.height = sh;
    }


    /**完成引导 */
    private compeGuide() {
        triggerGuideTool.savaAlGuideData();
        triggerGuideTool.isGuideing = false;
        triggerGuideTool.searchGuide = false;
        IAsync.dispatch(this.offBtnEvent, this);
        this.close();
    }


    /**展示引导 */
    private showGuide() {
        this.yindao_quan.active = true;
        this.guideTextRoot.active = true;
        if (triggerGuideTool.curGuideIdx > this.guideList.length - 1) {
            this.compeGuide();
            return;
        }
        let guide = () => {
            let lpos = this.getGuidePos(targetNd);
            let size = this.getMaskSize(targetNd);
            this.mask.setContentSize(size);
            this.mask.setPosition(lpos);
            this.yindao_quan.setPosition(lpos);
            let origin = this.mask.convertToNodeSpaceAR(this.prefabUINode.parent.convertToWorldSpaceAR(this.prefabUINode.position));
            this.backGround.setPosition(origin);
            this.setGuideTstPos(lpos);
            this.setGuideText();
            /**点击按钮 */
            const nodeAny = targetNd as any;
            nodeAny.guide = (e: cc.Event.EventTouch) => {
                triggerGuideTool.addGuideIdx(1);
                this.showGuide();
                targetNd.off(cc.Node.EventType.TOUCH_END, nodeAny.guide, targetNd);
            };
            targetNd.on(cc.Node.EventType.TOUCH_END, nodeAny.guide, targetNd);
        }

        let targetNd = triggerGuideTool.getCurGuideBtnNode();
        const nd = targetNd as any;
        let offBtnEvent = () => {
            if (nd && nd.guide) {
                targetNd.off(cc.Node.EventType.TOUCH_END, nd.guide, targetNd);
            }
        }
        offBtnEvent();
        IAsync.on(this.offBtnEvent, this, offBtnEvent)
        if (!targetNd) {
            triggerGuideTool.searchGuide = true;
            this.close();
        } else {
            guide();
        }
    }

    /**引导文字 */
    private setGuideText() {
        let text = NodeUtils.getChildByName(this.guideTextRoot, 'text_lb').getComponent(cc.RichText);
        text.string = triggerGuideTool.getGuideText();
    }

    /**引导文字位置 */
    private setGuideTstPos(guidePos: any) {
        const guideText = this.guideTextRoot;
        let num = guidePos.y >= 0 ? -1 : 1;
        guideText.y = this.mask.y + num * this.mask.height / 2 + num * 150;
    }

    /**获取引导位置 */
    private getGuidePos(targetNd: cc.Node): cc.Vec3 {
        let targetNode = targetNd;
        let targetWorld = targetNd.parent.convertToWorldSpaceAR(targetNode.position);
        let lpos = WndMgr.getBaseLayer().convertToNodeSpaceAR(targetWorld);
        return lpos;
    }

    /**可点击区域尺寸 */
    private getMaskSize(targetNd: cc.Node) {
        let targetNode = targetNd;
        return cc.size(targetNode.width, targetNode.height);

    }
}