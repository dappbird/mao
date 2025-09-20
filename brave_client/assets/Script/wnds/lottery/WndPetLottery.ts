import { AudioMgr } from "../../api/audio/AudioMgr";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ITimer } from "../../api/timer/ITimer";
import { E_Consts } from "../../consts/Consts";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import LayerPetCardItem from "./LayerPetCardItem";

export default class WndPetLottery extends PrefabUIWnd {
    /**奖励数据 */
    private rewardDt: SDDrop = null;
    /**卡片列表 */
    private itemList: cc.Node[] = [];
    /**首次获得的宠物ID列表 */
    newPetIdList: number[];
    /**
     * 初始化窗体
     */
    public init(content: string, newPetIdList: number[]): void {
        this.loadUIPrefab('lottery/lottery_pet');
        this.newPetIdList = newPetIdList;
        //解析json
        const drop = SDDrop.create();
        try {
            drop.initByDropString(content);
            this.rewardDt = drop;
        }
        catch (e) {
            SuspendTip.add('解析掉落数据失败');
            this.close();
            drop.destroy();
            return;
        }
    }


    /**
     * ui初始化shut
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        this.initView();
    }

    //界面信息设置
    private initView() {
        let petIdList = this.rewardDt.uniqIds[E_ItemType.Pet];
        let item = NodeUtils.getChildByName(this.prefabUINode, 'petCardItem');
        let posRoot = NodeUtils.getChildByName(this.prefabUINode, 'posRoot');
        let posList = posRoot.children;
        let count = 0; //计数
        let delayTime = 300; //延迟 ms
        let actionTime = 0.3; // 执行动作时间
        for (let i = 0; i < petIdList.length; ++i) {
            let posIdx = petIdList.length > 1 ? i : 3;
            ITimer.once(delayTime * i, this, () => {
                let itemNode = cc.instantiate(item);
                itemNode.y = -1200;
                posRoot.addChild(itemNode);
                this.itemList.push(itemNode);
                itemNode.active = true;
                let petDt = MyServer.sdPlayer.petManager.getPet(petIdList[i] || 1); //暂时没数据 用1代替
                //是否是首次获得
                let isFirst = this.newPetIdList.length > 0 && this.newPetIdList.indexOf(petIdList[i]) >= 0 ? true : false;
                let src = itemNode.getComponent(LayerPetCardItem);
                src.initView(petDt, isFirst);

                cc.tween(itemNode)
                    .to(actionTime, { position: cc.v3(posList[posIdx].x, posList[posIdx].y) }, { easing: 'smooth' })
                    .start();

                count++;
                if (count >= petIdList.length) {
                    this.setItemAction(0);
                }
            })
        }
    }


    /**展示动画
     * 
     * @param idx item列表索引
     * @returns 
     */
    private setItemAction(idx: number) {
        if (idx >= this.itemList.length) {
            ITimer.once(300, this, () => {
                Button.addDefaultListener(this.prefabUINode, () => {
                    this.close();
                }, cc.Button.Transition.SPRITE)

            })
            return;
        }
        let item = this.itemList[idx];
        let back_card = item.getChildByName('back_card');
        let front_card = item.getChildByName('front_card');
        let time = 0.3;
        cc.tween(back_card)
            .to(time, { scaleX: 0 })
            .call(() => {
                AudioMgr.play('lottery', null, false, E_Consts.EFFGROUP);
                cc.tween(front_card)
                    .to(time, { scaleX: 1 })
                    .call(() => {
                        this.setItemAction(idx + 1);
                    })
                    .start()
            })
            .start();
    }
}
