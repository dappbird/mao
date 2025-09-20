import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDItem } from "../../data/excel/CDItem";
import { MyServer } from "../../data/MyServer";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";

export enum SHOP_BUY_TYPE {
    /**商店购买 */
    SHOP,
    /**竞技场购买 */
    ARENA
}

/**商品购买-提示框*/
export class WndShopConfirm extends PrefabUIWnd {

    /**
     * 
     * @param itemdt 消耗道具数据
     * @param curCost 消耗数量
     * @param sendArgs 购买参数
     * @param type 是否是添加道具提示
     */
    public init(itemdt: CDItem, curCost: number, sendArgs: number[]): void {
        if (!itemdt) {
            SuspendTip.add('itemData is null');
            this.close();
            return
        }
        this.loadUIPrefab('shop/confirm', (node: cc.Node) => {
            const tl = NodeUtils.getChildByName(node, 'title').getComponent(cc.Label);
            tl.string = LanguageUtils.getV(665);
            let cell = node.getChildByName('wupinkuang_01');
            const rt = NodeUtils.getChildByName(node, 'content').getComponent(cc.RichText);
            let des = '';
            des = LanguageUtils.getV(5200406).replace('%s', curCost + LanguageUtils.getV(itemdt.name));
            rt.string = des;
            ComItemNodeUtils.updateInfo(itemdt.itemType, itemdt.id, cell, null);
            const btn_confirm = NodeUtils.getChildByName(node, 'btn_confirm');
            const btn_cancel = NodeUtils.getChildByName(node, 'btn_cancel');
            let itemNum = MyServer.sdPlayer.getItemNum(itemdt.id);
            let color = itemNum >= curCost ? '#FFFFFF' : '#FF0000';
            node.getChildByName('usenum').getComponent(cc.RichText).string = '<color=' + color + '>' + StringUtils.getBigNumberShow(itemNum) + '</c>' +
                '/' + StringUtils.getBigNumberShow(curCost);
            Button.addDefaultListener(btn_confirm, () => {
                IAsync.on(Proto.reqShopBuy(sendArgs[0], sendArgs[1], sendArgs[2]), this, (code: number, drop) => {
                    if (0 === code) {
                        // SuspendTip.add('购买成功');
                        WndGetReward.open(drop);

                    }
                    this.close();
                    return true;
                });

            });
            Button.addDefaultListener(btn_cancel, () => {
                this.close();
            });
        });
    }
}