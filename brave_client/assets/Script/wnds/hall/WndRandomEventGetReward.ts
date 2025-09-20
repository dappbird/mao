
import { IAsync } from "../../api/event/IAsync";
import { Spine } from "../../api/nodes/Spine";
import { CDItem } from "../../data/excel/CDItem";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { CommonTop2Layer } from "../com/layers/CommonTop2Layer";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";



/**随机事件 ---宝箱爆开 */
export class WndRandomEventGetReward extends PrefabUIWnd {
    drop: string;
    RewardIDList: number[] = [];

    public init(content: string): void {
        this.loadUIPrefab('ui/com/randomEventGetReward');
        this.drop = content;
        //解析json
        const drop = SDDrop.create();
        try {
            drop.initByDropString(content);
        }
        catch (e) {
            SuspendTip.add('解析掉落数据失败');
            this.close();
            drop.destroy();
            return;
        }
        let addShow = (id: number) => {
            this.RewardIDList.push(id);
        }
        //唯一性
        {
            const idList = drop.uniqIds;

            for (let itemType = 0, len = idList.length; itemType < len; itemType++) {
                const list = idList[itemType];
                for (let i = 0, l2 = list.length; i < l2; i++) {
                    addShow(list[i]);
                }
            }
            //邮件中的物品
            if (drop.inBagMailId > 0) {
                const mail = MyServer.sdPlayer.mailBox.getMail(drop.inBagMailId);
                if (mail
                    && mail.drop
                    && mail.drop.getEquipKeys().length > 0) {
                    const ks = mail.drop.getEquipKeys();
                    const vs = mail.drop.getEquipValues();
                    for (let i = 0, len = ks.length; i < len; i++) {
                        addShow(ks[i]);
                    }
                }
            }
        }

        //可叠加道具
        {
            const ks = drop.itemMap.getKeys();
            const vs = drop.itemMap.getValues();
            for (let i = 0, len = ks.length; i < len; i++) {
                const config = CDItem.getData(ks[i]);
                if (config) {
                    addShow(ks[i]);
                }
                else {
                    console.error('drop info error , drop id = ' + ks[i] + '.');
                }
            }
        }
    }

    /**UI初始化 */
    protected initPrefabUI(node: cc.Node) {
        Spine.createAsync('baoxiangkaiqi/baoxiangkaiqi', (sp: Spine) => {
            if (!sp) {
                return;
            }
            //sp.scale = 3
            sp.zIndex = 1;
            sp.name = 'sp';
            node.addChild(sp);
            sp.play('baoxiangkaiqi', false);
            sp.onceAutoHold(() => {
                for (let i = 0; i < this.RewardIDList.length; ++i) {
                    let itemIDList = CommonTop2Layer.ITEM_IDS;
                    if (itemIDList.indexOf(this.RewardIDList[i]) >= 0) {
                        IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.E_getItemEff), this.RewardIDList);
                        continue;
                    }
                    WndGetReward.open(this.drop);
                }
                this.close();
            }, 0, true);
        }, node)
    }
}