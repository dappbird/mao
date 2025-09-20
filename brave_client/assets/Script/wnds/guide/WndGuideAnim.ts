
import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { ITimer } from "../../api/timer/ITimer";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndGameMain } from "../hall/WndGameMain";
import { guideTool } from "./guideTool";

/**是否播放开场动画KEY */
export const WndGuideAnim_isShow = 'WndGuideAnim_isShow';
/**
 * 开场动画
 */
export class WndGuideAnim extends PrefabUIWnd {

    /**图片索引 */
    private curPicIdx = 1;
    /**当前页面索引 */
    private curPagesIdx = 1;
    /**动作延迟时间 */
    private delayTime = 2;
    /**是否可以继续播放 */
    private isCanRun = true;
    /**文字索引 */
    private strIdx = 0;
    /**内容描述索引 */
    strArr: number[];
    continue_lb: cc.Node;
    /**初始化 */
    public init(): void {
        this.loadUIPrefab('guide/guideAnim');
    }
    /**初始化 */
    protected initPrefabUI(node: cc.Node): void {
        this.strArr = guideTool.getAnimLabelIdxArr();
        //点击继续
        {
            this.continue_lb = NodeUtils.getChildByName(this.prefabUINode, 'continue_lb');
            this.continue_lb.getComponent(cc.Label).string = LanguageUtils.getV(5200502);
            let time = 0.8;
            cc.tween(this.continue_lb)
                .repeatForever(cc.tween().to(time, { opacity: 0 }).to(time, { opacity: 255 }))
                .start();
        }

        /**点击屏幕 */
        Button.addDefaultListener(node, () => {
            if (!this.isCanRun) {
                return;
            }
            this.continue_lb.active = false;
            let picNode = NodeUtils.getChildByName(node, '' + this.curPicIdx);
            cc.Tween.stopAllByTarget(picNode);
            let pageNode = NodeUtils.getChildByName(node, 'page' + this.curPagesIdx);
            if (!pageNode) {
                this.enterGame();
                return;
            }
            this.curPicIdx++;
            if (this.curPicIdx > pageNode.children.length) {
                pageNode.active = false;
                this.curPicIdx = 1;
                this.curPagesIdx++;
            }
            updateAction()
        }, cc.Button.Transition.COLOR)

        //跳过
        {
            let skip_btn = NodeUtils.getChildByName(node, 'skip_btn');
            skip_btn.getComponent(cc.Label).string = LanguageUtils.getV(5200501);
            Button.addDefaultListener(skip_btn, () => {
                this.enterGame();
                return;
            })
        }

        /**更新动作 */
        let updateAction = () => {
            this.isCanRun = false;
            let pageNode = NodeUtils.getChildByName(node, 'page' + this.curPagesIdx);
            let picNode = NodeUtils.getChildByName(pageNode, '' + this.curPicIdx);
            if (!picNode || !pageNode) {
                this.enterGame();
                return;
            }

            this.getPlayAnim(picNode, pageNode, updateAction);
        }
        updateAction();
    }


    /**执行动作 */
    private getPlayAnim(picNode: cc.Node, pageNode: cc.Node, updateAction: Function) {
        /**切换动作 */
        let changeRun = () => {
            if (this.curPicIdx < pageNode.children.length) {
                this.curPicIdx++;
                updateAction();
            }
        }
        /**动作执行 */
        let action = (picNode: cc.Node, time: number, actionObj: Object) => {
            cc.tween(picNode)
                .to(time, actionObj)
                .call(() => {
                    this.isCanRun = true;
                    let child = picNode.children;
                    for (let i = 0; i < child.length; ++i) {
                        cc.tween(child[i])
                            .to(0.5, { scale: 1 })
                            .call(() => {
                                let lb = child[i].children[0];
                                if (lb) {
                                    lb.getComponent(cc.Label).string = LanguageUtils.getV(this.strArr[this.strIdx]);
                                    this.strIdx++;
                                }
                            })
                            .start()
                    }
                    if (this.curPicIdx >= pageNode.children.length) {
                        this.continue_lb.active = true;
                    }
                })
                .delay(this.delayTime)
                .call(() => {
                    changeRun();
                })
                .start()
        }
        picNode.active = true;
        /**第1页 */
        if (this.curPagesIdx === 1) {
            switch (this.curPicIdx) {
                case 1: {
                    action(picNode, 0.5, { x: 0 });
                    break
                }
                case 2: {
                    action(picNode, 1, { scale: 0.6 });
                    break
                }
                case 3: {
                    action(picNode, 1, { x: 0 });
                    break
                }
                case 4: {
                    action(picNode, 1, { scale: 0.5 });
                    break
                }
            }

        }
        /**第2页 */
        else if (this.curPagesIdx === 2) {
            switch (this.curPicIdx) {
                case 1: {
                    action(picNode, 0.5, { scale: 0.5 });
                    break
                }
                case 2: {
                    action(picNode, 1, { x: -86 });
                    break
                }
                case 3: {
                    action(picNode, 1, { x: 112 });
                    break
                }
                case 4: {
                    action(picNode, 1, { scale: 0.5 });
                    break
                }
            }
        }
        /**第3页 */
        else if (this.curPagesIdx === 3) {
            switch (this.curPicIdx) {
                case 1: {
                    action(picNode, 0.5, { x: 0 });
                    break
                }
                case 2: {
                    action(picNode, 1, { scale: 0.5 });
                    break
                }
                case 3: {
                    action(picNode, 1, { x: -50 });
                    break
                }
                case 4: {
                    action(picNode, 1, { scale: 0.5 });
                    break
                }
                case 5: {
                    action(picNode, 1, { scale: 0.5 });
                    break
                }
            }
        }
    }


    /**进入游戏 */
    private enterGame(): void {
        let isShow = JSON.stringify(true);
        IAsync.on(Proto.reqSetClientInfo(WndGuideAnim_isShow, isShow), this, (code: number) => { return true; });
        WndGameMain.open();
        ITimer.once(3680, this, () => {
            WndMgr.keepTo(WndGameMain);
        });
    }
}

