import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDDrop } from "../../data/excel/CDDrop";
import { CDStage } from "../../data/excel/CDStage";
import { CEDrop } from "../../data/excel_extend/CEDrop";
import { CEStage } from "../../data/excel_extend/CEStage";
import { MyServer } from "../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../data/RedSpot";
import { SDTrainTower } from "../../data/server/SDTrialTower";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";

/**
 * 试练塔-宝箱
 */
export class WndTrialBox extends PrefabUIWnd {
    getBtnTitle: cc.Node; //领取按钮上的文字节点

    /**
     * 初始化窗体
     */
    public init(): void {
        this.loadUIPrefab('trial_tower/trial_box');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        NodeUtils.touchNodesOutside([node], this);

        // title
        const title = cc.find('title', node)
        title.getComponent(cc.Label).string = LanguageUtils.getV(489)

        // info
        const info = cc.find('info', node)
        const curStageIndex = SDTrainTower.getStageIndex(MyServer.sdPlayer.trialTower.stageId);
        info.getComponent(cc.Label).string = LanguageUtils.getV(490).replace('%s', curStageIndex.toString());

        // tips
        const tips = cc.find('tips', node);
        tips.getComponent(cc.Label).string = LanguageUtils.getV(492);

        this.getBtnTitle = NodeUtils.getChildByName(this, 'title1');

        this.clickGetBtn();
        this.initReward();
        this.isDailyEnable();
    }

    //是否已经领过
    private isDailyEnable() {
        let isGet = SDTrainTower.isDailyBoxEnable(MyServer.sdPlayer);
        let lb = this.getBtnTitle.getComponent(cc.Label);
        if (!isGet) {
            const getBtn = cc.find('get', this.prefabUINode);
            Button.removeDefaultListener(getBtn);
            getBtn.gray = true;
            lb.string = LanguageUtils.getV(491);
        }
        else {
            lb.string = LanguageUtils.getV(603);
        }
    }

    //点击领取每日奖励
    private clickGetBtn() {
        const getBtn = cc.find('get', this.prefabUINode)
        RedSpot.addRedPoint(getBtn, [E_RedEvent.RedPoint_TrialBox_Update], RED_TYPE.common);
        Button.addDefaultListener(getBtn, () => {
            IAsync.on(Proto.reqTrialTowerDailyReward(), this, (code: number, drop: string) => {
                if (0 === code) {
                    getBtn.gray = true;
                    SuspendTip.add('领取成功')
                    this.getBtnTitle.getComponent(cc.Label).string = LanguageUtils.getV(491);
                    WndGetReward.open(drop);
                }
                else {
                    if (code === 1) {
                        SuspendTip.add('试练塔未开启');
                    }
                    else if (code === 2) {
                        SuspendTip.add('请先通过第一关');
                    }
                    else if (code === 3) {
                        SuspendTip.add('每日只能领取一次奖励');
                    }
                }
                return true;
            });
        })
    }

    //初始化奖励列表
    private initReward() {

        const reward = this.prefabUINode.getChildByName('reward');
        const layout = reward.getComponent(cc.Layout);
        let icon = this.prefabUINode.getChildByName('icon');
        let curPassStage = MyServer.sdPlayer.trialTower.stageId - 1;


        let data = CDStage.getData(curPassStage);
        let dropId = data.cleanReward; //掉落ID
        let dorpList: CDDrop[] = [];
        CEDrop.getPossibleDropConfigList(MyServer.sdPlayer, dropId, dorpList)
        let len = dorpList.length;
        //创建ICON
        for (let i = 0; i < len; i++) {
            let item = cc.instantiate(icon);
            item.active = true;
            reward.addChild(item);
            ComItemNodeUtils.updateInfo(dorpList[i].itemType, dorpList[i].itemid, item, undefined, 0, false, true, dorpList[i].num);
        }
    }
}