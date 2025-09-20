
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDDrop } from "../../data/excel/CDDrop";
import { CDStage } from "../../data/excel/CDStage";
import { CEDrop } from "../../data/excel_extend/CEDrop";
import { CEStage } from "../../data/excel_extend/CEStage";
import { MyServer } from "../../data/MyServer";
import { SDServer } from "../../data/server/SDServer";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";


/**
 * 世界boss-首次挑战奖励
 */
export class WndWorldBossFirstReward extends PrefabUIWnd {

    public init(): void {
        this.loadUIPrefab('boss/boss_box');
    }


    protected initPrefabUI(node: cc.Node): void {
        NodeUtils.touchNodesOutside([node], this);

        {
            const word = NodeUtils.getChildByName(node, 'title').getComponent(cc.Label);
            word.string = LanguageUtils.getV(542);
        }

        {
            const word = NodeUtils.getChildByName(node, 'tips').getComponent(cc.Label);
            word.string = LanguageUtils.getV(543);
        }

        const idx = SDServer.getPassWeekDay(MyServer.sdPlayer);
        const stageId = CEStage.worldBossStage.getKeys()[idx];
        if (!stageId) {
            this.close();
            SuspendTip.add('找不到世界Boss每日首次奖励配置信息');
            return;
        }

        const config = CDStage.getData(stageId);
        const rewards = config.bossReward;
        this.initReward(rewards);
    }

    //初始化奖励列表
    private initReward(rewardsID) {
        const item_prefab = NodeUtils.getChildByName(this.prefabUINode, 'item_prefab')
        let content = NodeUtils.getChildByName(this.prefabUINode, 'content')
        let dropId = rewardsID; //掉落ID
        let dorpList: CDDrop[] = [];
        CEDrop.getPossibleDropConfigList(MyServer.sdPlayer, dropId, dorpList)
        let len = dorpList.length;
        //创建ICON
        for (let i = 0; i < len; i++) {
            let item = cc.instantiate(item_prefab);
            item.active = true;
            content.addChild(item);
            ComItemNodeUtils.updateInfo(dorpList[i].itemType, dorpList[i].itemid, item, undefined, 0, false, true, dorpList[i].num);
        }
    }
}
