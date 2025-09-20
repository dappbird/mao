import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDSettingsHead } from "../../data/excel/CDSettingsHead";
import { MyServer } from "../../data/MyServer";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import headItem from "./headItem";


export default class WndchangeHead extends PrefabUIWnd {
    private content: cc.Node;
    defaultHead: cc.Node;
    private curChooseHeadID: number; //当前选择的头像ID
    private curUseHeadID: number;   //玩家当前使用的头像ID

    public init(): void {
        this.loadUIPrefab('settings/changeHead');
    }

    //初始化UI
    protected initPrefabUI(node: cc.Node) {
        NodeUtils.touchNodesOutside([node], this);
        this.initDt();
        this.baseInfoSetting();

    }
    //初始化数据
    private initDt() {
        this.curChooseHeadID = 0;
        this.curUseHeadID = MyServer.sdPlayer.playerInfo.headIcon;
    }

    //头像信息设置
    private baseInfoSetting() {
        let headBg = NodeUtils.getChildByName(this.prefabUINode, 'headBg');
        this.defaultHead = NodeUtils.getChildByName(headBg, 'headItem');
        this.defaultHead.getComponent(headItem).initAttr(this.curUseHeadID);
        this.content = NodeUtils.getChildByName(this.prefabUINode, 'content');
        this.initHeadList();
        this.clickSureBtn();

    }

    //点击更换头像按钮
    private clickSureBtn() {
        const sureBtn = NodeUtils.getChildByName(this.prefabUINode, 'button_b');
        Button.addDefaultListener(sureBtn, () => {
            if (this.curUseHeadID === this.curChooseHeadID) {
                SuspendTip.add('用户已是当前选择头像 无需更换');
                return;
            }
            IAsync.on(Proto.reqSetHeadIcon(this.curChooseHeadID), this, (code: number, iconId: string) => {
                if (0 === code) {
                    this.defaultHead.getComponent(headItem).initAttr(iconId);
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.ChangeHead), iconId);
                    SuspendTip.add('更换头像成功');
                    this.close();
                }
                else if (1 === code) {
                    SuspendTip.add('头像更改前后一致');
                }
                else if (2 === code) {
                    SuspendTip.add('未拥有过宠物');
                }
                else if (3 === code) {
                    SuspendTip.add('皮肤未解锁');
                }
                return true;
            });

        })
    }

    //初始化头像列表
    private initHeadList() {
        const headData = CDSettingsHead.datas.getValues();
        let headNode = NodeUtils.getChildByName(this.prefabUINode, 'headItem')
        headNode.active = false;
        for (let i = 0; i < headData.length; ++i) {
            const node = NodeUtils.instantiate(headNode);
            const src = node.getComponent(headItem);
            //初始化头像属性
            src.initAttr(headData[i].id);
            this.content.addChild(node);
            node.active = true;
            /**头像状态 */
            let use_sp = NodeUtils.getChildByName(node, 'use_sp');
            let unlock_sp_bg = NodeUtils.getChildByName(node, 'unlockNode');
            let highLight = NodeUtils.getChildByName(node, 'highLight');
            let isUnLock = true;
            let updateHeadState = () => {
                use_sp.active = this.curUseHeadID == headData[i].id;
                unlock_sp_bg.active = !isUnLock;
                //初始选择高亮设置
                highLight.active = this.curChooseHeadID == i;
            }
            //点击头像
            Button.addDefaultListener(node.children[0], (btn) => {
                if (!isUnLock) {
                    return;
                }
                this.cancelAllHighLight();
                node.getChildByName('highLight').active = true;
                let src = node.getComponent(headItem);
                this.curChooseHeadID = src.getIdx();
            })
            updateHeadState();


        }
    }

    //隐藏列表点击高亮
    private cancelAllHighLight() {
        let child = this.content.children;
        for (let i = 0; i < child.length; ++i) {
            let highLight = child[i].getChildByName('highLight');
            if (highLight.active) {
                highLight.active = false;
            }
        }
    }
}
