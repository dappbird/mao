import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDItem } from "../../data/excel/CDItem";
import { CDLordGlobal } from "../../data/excel/CDLordGlobal";
import { E_LordGlobal } from "../../data/defs/lord/E_LordGlobal";
import { Proto } from "../../proto/Proto";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";


export default class WndRedeem extends PrefabUIWnd {

    public init(): void {
        this.loadUIPrefab('settings/redeem');
    }

    //ui初始化
    protected initPrefabUI(node: cc.Node): void {
        NodeUtils.touchNodesOutside([node], this);
        this.infoSetting(node);
    }

    //信息设置
    private infoSetting(node: cc.Node) {
        const confirm_btn = NodeUtils.getChildByName(node, 'confirm_btn');
        const editBox = NodeUtils.getChildByName(node, 'editBox').getComponent(cc.EditBox);
        const consumeNum_lb = NodeUtils.getChildByName(node, 'consumeNum_lb');
        const icon = NodeUtils.getChildByName(node, 'consumeIcon_sp');

        //消耗道具
        const consumeNum = CDLordGlobal.getData(E_LordGlobal.SetNameItemCost).value;
        const itemID = CDLordGlobal.getData(E_LordGlobal.SetNameItemID).value;
        const itemConfig = CDItem.getData(itemID);
        Loader.loadDynamicSprite(icon, 'com_res/icons/' + itemConfig.icon);
        consumeNum_lb.getComponent(cc.Label).string = consumeNum.toString();

        //点击确认改名
        Button.addDefaultListener(confirm_btn, () => {
            const cmd = editBox.string.trim();
            IAsync.on(Proto.reqGMCmd(cmd), this, (code: number, msg: any) => {
                if (0 === code) {
                    SuspendTip.add('gm命令执行成功');
                }
                if (code > 0) {
                    if (msg.desc) {
                        SuspendTip.add(msg.desc);
                    }
                }
                return true;
            });
        })
    }
}
