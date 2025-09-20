import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDItem } from "../../data/excel/CDItem";
import { CDLordGlobal } from "../../data/excel/CDLordGlobal";
import { E_LordGlobal } from "../../data/defs/lord/E_LordGlobal";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { MyServer } from "../../data/MyServer";
import { Proto } from "../../proto/Proto";
import { WndIconUtils } from "../utils/WndIconUtils";
import { GOGUIDE_CHANGE_NAME_EVENT, GOGUIDE_CLOSE_FINGER_EVENT, guideTool } from "../guide/guideTool";


export default class WndChangeName extends PrefabUIWnd {
    /**第一次改名 */
    private FirstChangeName: boolean;

    public init(isFirst?: boolean): void {
        this.FirstChangeName = isFirst;
        this.loadUIPrefab('settings/gaiming');
    }

    //ui初始化
    protected initPrefabUI(node: cc.Node): void {
        NodeUtils.touchNodesOutside([node], this);
        this.infoSetting(node);

    }

    /**用来监听点击输入框 */
    private guideEvent(target: cc.EditBox) {
        //用来判断是不是第一次登入游戏
        let lastLogoutTime = MyServer.sdPlayer.playerInfo.lastLogoutTime;
        let isGuide = lastLogoutTime <= 0;
        if (isGuide) {
            target.node.on('editing-did-began', () => {
                IAsync.dispatch(GOGUIDE_CLOSE_FINGER_EVENT);
                target.node.off('editing-did-began');
            })
        }

    }

    //信息设置
    private infoSetting(node: cc.Node) {
        const confirm_btn = NodeUtils.getChildByName(node, 'guide_confirm_btn');
        confirm_btn.name = guideTool.getGuideBtnNameByIdx(0);
        const editBox = NodeUtils.getChildByName(node, 'editBox').getComponent(cc.EditBox);
        const consumeNum_lb = NodeUtils.getChildByName(node, 'consumeNum_lb');
        const icon = NodeUtils.getChildByName(node, 'consumeIcon_sp');
        icon.active = !this.FirstChangeName;
        this.guideEvent(editBox)
        //消耗道具
        const consumeNum = CDLordGlobal.getData(E_LordGlobal.SetNameItemCost).value;
        const itemID = CDLordGlobal.getData(E_LordGlobal.SetNameItemID).value;
        const itemConfig = CDItem.getData(itemID);
        let path = WndIconUtils.getItemIconUrl(itemConfig);
        Loader.loadDynamicSprite(icon, path);
        consumeNum_lb.getComponent(cc.Label).string = consumeNum.toString();

        //点击确认改名
        let now = MyServer.sdPlayer.getItemNum(itemID);
        const need = consumeNum;
        const curNickName = MyServer.sdPlayer.playerInfo.nickname;
        Button.addDefaultListener(confirm_btn, () => {
            let nickName = editBox.string.trim();
            if (nickName.length < 1) {
                SuspendTip.add('请输入名字');
                return;
            } else if (now < need && !this.FirstChangeName) {
                SuspendTip.add('所需道具不足');
                return;
            } else if (editBox.string == curNickName) {
                SuspendTip.add('您当前正在使用这个名字！');
                return;
            }
            IAsync.on(Proto.reqSetNickname(nickName), this, (code: number, nickName: string) => {
                /**触发下一步引导 */
                let isNextGuide = 0 === code;
                IAsync.dispatch(GOGUIDE_CHANGE_NAME_EVENT, isNextGuide);
                if (0 === code) {
                    SuspendTip.add('修改名称成功');
                    this.close();
                }
                else {
                    if (1 === code) {
                        SuspendTip.add('昵称前后一致');
                    }
                    else if (2 === code) {
                        SuspendTip.add('昵称已存在，不可重复');
                    }
                    else if (3 === code) {
                        SuspendTip.add('角色昵称信息修改失败');
                    }
                    else if (4 === code) {
                        SuspendTip.add('昵称修改太频繁');
                    }
                }
                return true;
            });
        })
    }
}
