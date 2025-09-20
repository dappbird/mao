
import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { E_WndPriority } from "../../api/nodes/wnd/Wnd";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndGetReward } from "../com/WndGetReward";
import { GOGUIDE_CHANGE_NAME_EVENT, GOGUIDE_CLOSE_FINGER_EVENT, guideTool } from "./guideTool";

/**
 * 强制引导
 */
export class WndGuide extends PrefabUIWnd {
    private finger: cc.Node;
    private mask: cc.Node;
    private backGround: cc.Node;
    /**引导位置信息 */
    private guideBtnList: string[] = [];
    private yindao_quan: cc.Node;
    private guideTextRoot: cc.Node;

    /**初始化 */
    public init(): void {
        this.setAutoMask(false);
        this.setWndPriority(E_WndPriority.PlayerGuide);
        this.wndSwallowTouchEvent = false;
        this.guideBtnList = guideTool.guideList;
        this.loadUIPrefab('guide/guideView');

    }
    /**初始化 */
    protected initPrefabUI(node: cc.Node): void {
        this.finger = NodeUtils.getChildByName(node, 'finger');
        this.yindao_quan = NodeUtils.getChildByName(node, 'yindao_quan');
        this.mask = NodeUtils.getChildByName(node, 'mask');
        this.backGround = NodeUtils.getChildByName(node, 'backGround');
        this.guideTextRoot = NodeUtils.getChildByName(node, 'text_lb_root');
        guideTool.addGuideSpine(this.yindao_quan);
        this.fullView();
        guideTool.isGuideing = true;
        this.showGuide();
        /**点击改名输入框 引导文字 手指消失 */
        IAsync.on(GOGUIDE_CLOSE_FINGER_EVENT, this, () => {
            this.yindao_quan.active = false;
            this.guideTextRoot.active = false;
        });
        const skipBtn = NodeUtils.getChildByName(node, 'skip_btn');
        Button.addDefaultListener(skipBtn, () => {
            let maxGuideIdx = guideTool.guideList.length;
            guideTool.addGuideIdx(maxGuideIdx);
            guideTool.isGuideing = false;
            this.close();
        })
    }

    /**黑色遮罩自适应 */
    private fullView() {
        const sw = cc.visibleRect.width;
        const sh = cc.visibleRect.height;
        this.backGround.width = sw;
        this.backGround.height = sh;
    }


    /**展示引导 */
    private showGuide() {
        this.yindao_quan.active = true;
        this.guideTextRoot.active = true;
        if (guideTool.guideIdx > guideTool.guideList.length - 1) {
            guideTool.isGuideing = false;
            this.close();
            return;
        }

        /**开始引导 */
        let beginGuide = () => {
            let lpos = this.getGuidePos(targetNd);
            let size = this.getMaskSize(targetNd);
            /**挖洞尺寸位置 */
            this.mask.setContentSize(size);
            this.mask.setPosition(lpos);
            this.yindao_quan.setPosition(lpos);
            this.backGround.setPosition(this.mask.convertToNodeSpaceAR(this.prefabUINode.parent.convertToWorldSpaceAR(this.prefabUINode.position)));
            this.setGuideTstPos(lpos);
            this.setGuideText();
            /**进入下一步引导 */
            let nextGuide = () => {
                if (guideTool.guideIdx <= guideTool.guideList.length - 1) {
                    this.setGuideBtnCb();
                    guideTool.addGuideIdx(1);
                    this.showGuide();
                }
            }
            /**第一步改名特殊处理 */
            if (guideTool.guideIdx === 0) {
                IAsync.on(GOGUIDE_CHANGE_NAME_EVENT, this, (isNext: boolean) => {
                    if (!isNext) {
                        return;
                    }
                    nextGuide();
                })
            } else {
                /**点击引导按钮下一步 */
                const nodeAny = targetNd as any;
                nodeAny.guide = (e: cc.Event.EventTouch) => {
                    nextGuide();
                    targetNd.off(cc.Node.EventType.TOUCH_END, nodeAny.guide, targetNd);
                };
                targetNd.on(cc.Node.EventType.TOUCH_END, nodeAny.guide, targetNd);
            }

        }
        /**当前引导按钮 */
        let targetNd = guideTool.getCurGuideBtnNode();
        if (!targetNd) {
            guideTool.searchGuide = true;
            this.close();
        } else {
            beginGuide();
        }
    }

    /**引导一些按钮要特殊处理 */
    private setGuideBtnCb() {
        if (guideTool.guideIdx === 6) {
            WndMgr.close(WndGetReward);
        }
    }

    /**引导文字 */
    private setGuideText() {
        let text = NodeUtils.getChildByName(this.guideTextRoot, 'text_lb').getComponent(cc.RichText);
        text.string = guideTool.getGuideText();
    }

    /**引导文字位置 */
    private setGuideTstPos(guidePos: any) {
        const guideText = this.guideTextRoot;
        let num = guidePos.y >= 0 ? -1 : 1;
        guideText.y = this.mask.y + num * this.mask.height / 2 + num * 150;
    }

    /**获取引导位置 */
    private getGuidePos(targetNd: cc.Node): cc.Vec3 {
        let guideIdx = guideTool.guideIdx;
        let targetNode = targetNd;
        /**改名引导位置特殊化 */
        if (guideIdx === 0) {
            targetNode = targetNd.parent;
        }
        let targetWorld = targetNd.parent.convertToWorldSpaceAR(targetNode.position);
        let lpos = WndMgr.getBaseLayer().convertToNodeSpaceAR(targetWorld);
        return lpos;
    }

    /**可点击区域尺寸 */
    private getMaskSize(targetNd: cc.Node) {
        let guideIdx = guideTool.guideIdx;
        let targetNode = targetNd;
        /**区域特殊化 */
        if (guideIdx === 0) {
            targetNode = targetNd.parent;
        }
        return cc.size(targetNode.width, targetNode.height);

    }
}