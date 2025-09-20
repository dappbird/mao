import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDItem } from "../../data/excel/CDItem";
import { E_ItemID } from "../../data/defs/item/E_ItemID";
import { MyServer } from "../../data/MyServer";
import { SDTalent } from "../../data/server/SDTalent";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { StringUtils } from "../../api/utils/StringUtils";

export default class WndPointReset extends PrefabUIWnd {

    itemConfig: CDItem; //消耗道具的配置数据

    /**
     * 初始化窗体
     */
    public init(info): void {
        this.loadUIPrefab('tianfu/tanchuang');
    }


    /**
     * ui初始化shut
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        //标题
        let title = NodeUtils.getChildByName(node, 'biaoti_lab');
        title.getComponent(cc.Label).string = LanguageUtils.getV(663);

        //按钮
        let sure_btn = NodeUtils.getChildByName(node, 'sure_btn');
        let cancel_btn = NodeUtils.getChildByName(node, 'cancel_btn');
        let cancel_lb = NodeUtils.getChildByName(node, 'cancel_lb');
        let sure_lb = NodeUtils.getChildByName(node, 'sure_lb');
        cancel_lb.getComponent(cc.Label).string = LanguageUtils.getV(664);
        sure_lb.getComponent(cc.Label).string = LanguageUtils.getV(509);
        Button.addDefaultListener(sure_btn, this.reset.bind(this));
        Button.addDefaultListener(cancel_btn, () => {
            this.close();
        });

        //道具数据

        this.itemConfig = CDItem.getData(E_ItemID.Diamonds);

        //道具数值
        let useNum_lb = NodeUtils.getChildByName(node, 'useNum_lb');
        let itemNum = MyServer.sdPlayer.getItemNum(E_ItemID.Diamonds); //道具数量
        let useNum = SDTalent.getResetTalentCost(MyServer.sdPlayer); //消耗值
        useNum_lb.getComponent(cc.Label).string = StringUtils.getBigNumberShow(useNum) + '/' + StringUtils.getBigNumberShow(itemNum);

        //icon设置
        let icon = NodeUtils.getChildByName(node, 'icon');
        icon.active = true;


        ComItemNodeUtils.updateInfo(this.itemConfig.itemType, E_ItemID.Diamonds, icon, undefined, 0, false, true);
        //tips消耗提示文本
        let tips_lb = NodeUtils.getChildByName(node, 'tips_lb');
        tips_lb.getComponent(cc.Label).string = useNum.toString();

    }


    //重置天赋点
    public reset() {
        let isReset = SDTalent.isCanResetTalent(MyServer.sdPlayer);
        if (!isReset) {
            SuspendTip.add('钻石不足');
            return;
        }

        IAsync.on(Proto.reqTalentReset(), this, (code) => {
            if (0 === code) {
                SuspendTip.add('重置成功');
                this.close();
            }
            return true;
        });


    }
}
