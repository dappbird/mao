import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { StringUtils } from "../../api/utils/StringUtils";
import { CDBuyTimes } from "../../data/excel/CDBuyTimes";
import { CDItem } from "../../data/excel/CDItem";
import { CDPetGlobal } from "../../data/excel/CDPetGlobal";
import { E_PetGlobal } from "../../data/defs/pet/E_PetGlobal";
import { MyServer } from "../../data/MyServer";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";

/**
 * 宠物-背包扩容
 */
export class WndPetExtendCapacity extends PrefabUIWnd {

    /**
     * 初始化窗体
     */
    public init(): void {
        this.loadUIPrefab('pet/pet_extend_capacity');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        //标题
        {
            const word = NodeUtils.getChildByName(node, 'title').getComponent(cc.Label);
            word.string = LanguageUtils.getV(425);
        }

        //说明
        {
            const word = NodeUtils.getChildByName(node, 'content').getComponent(cc.RichText);
            let v = LanguageUtils.getV(426);
            v = v.replace('%s', '<color=#00ff00>' + CDPetGlobal.getData(E_PetGlobal.BagLvCapacity).value + '</c>');
            word.string = v;
        }

        const itemID = CDPetGlobal.getData(E_PetGlobal.BagExtendCostItemID).value;

        //图标与数量
        {
            const bg = NodeUtils.getChildByName(node, 'cost_bg');
            const icon = NodeUtils.getChildByName(bg, 'icon');
            const itemConfig = CDItem.getData(itemID);
            Loader.loadDynamicSprite(icon, 'com_res/icons/' + itemConfig.icon)

            const num = NodeUtils.getChildByName(node, 'num').getComponent(cc.Label);
            const normalColor = num.node.color;
            const update = () => {
                const now = MyServer.sdPlayer.getItemNum(itemID);
                const need = this.getCostNum();
                num.string = StringUtils.getBigNumberShow(need) + '/' + StringUtils.getBigNumberShow(now);
                num.node.color = need <= now ? normalColor : cc.Color.RED;
            };
            update();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), num.node, (k: number) => {
                if (k === itemID) {
                    update();
                }
            });
        }

        //返回按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_cancel');
            Button.addDefaultListener(btn, () => {
                this.close();
            });
        }

        //按钮
        {
            const btn = NodeUtils.getChildByName(node, 'btn_confirm');
            Button.addDefaultListener(btn, () => {
                this.processExtend();
            });
            const update = () => {
                const now = MyServer.sdPlayer.getItemNum(itemID);
                const need = this.getCostNum();
                btn.gray = now < need;
            };
            update();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), btn, (k: number) => {
                if (k === itemID) {
                    update();
                }
            });
        }
    }


    /**
     * 获取消耗值
     * @returns 
     */
    protected getCostNum(): number {
        let config = CDBuyTimes.getData(MyServer.sdPlayer.petManager.bagLevel);
        if (!config) {
            const vs = CDBuyTimes.datas.getValues();
            config = vs[vs.length - 1];
        }
        return config.petBagCost;
    }

    /**
     * 扩容
     */
    protected processExtend(): void {
        IAsync.on(Proto.reqPetBagExtend(), this, (code: number) => {
            if (0 === code) {
                SuspendTip.add('恭喜您宠物背包扩容成功！');
            }
            this.close();
            return true;
        });
    }
}