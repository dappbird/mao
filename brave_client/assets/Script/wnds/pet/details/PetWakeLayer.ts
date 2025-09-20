import { AudioMgr } from "../../../api/audio/AudioMgr";
import { IAsync } from "../../../api/event/IAsync";
import { Loader } from "../../../api/io/Loader";
import { Button } from "../../../api/nodes/button/Button";
import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
import { HashMap } from "../../../api/struct/HashMap";
import { ApiUtils } from "../../../api/utils/ApiUtils";
import { E_Consts } from "../../../consts/Consts";
import { CDItem } from "../../../data/excel/CDItem";
import { CDPet } from "../../../data/excel/CDPet";
import { CDPetWake } from "../../../data/excel/CDPetWake";
import { CDPetWakeStage } from "../../../data/excel/CDPetWakeStage";
import { CEPetWakeStage } from "../../../data/excel_extend/CEPetWakeStage";
import { MyServer } from "../../../data/MyServer";
import { E_RedEvent, RedSpot, RED_TYPE } from "../../../data/RedSpot";
import { Pet } from "../../../data/struct/Pet";
import { Proto } from "../../../proto/Proto";
import { LanguageUtils } from "../../../utils/LanguageUtils";
import { SuspendTip } from "../../com/SuspendTip";
import { WndPetWakeLevel } from "../WndPetWakeLevel";
import { PetAttributeLayer } from "./PetAttributeLayer";

/**
 * 宠物界面-觉醒
 */
export class PetWakeLayer extends cc.Node {

    /**预制节点 */
    protected prefabNode: cc.Node = null;
    /**宠物id */
    protected petId = 0;

    /**
     * 构造
     * @param cb 
     */
    public constructor(id: number, cb: Function) {
        super();
        this.petId = id;
        NodeUtils.addDefaultWidget(this);
        Loader.loadRes('prefabs/pet/pet_awaken', cc.Prefab, (err: any, res: cc.Prefab) => {
            if (ApiUtils.isDestroyed(this)) {
                return;
            }
            const node = NodeUtils.instantiate(res);
            node.zIndex = 1;
            this.addChild(node);
            cb && cb();

            //初始化ui
            this.prefabNode = node;
            this.initUI();
        });
    }


    /**初始化ui */
    protected initUI(): void {

        //顶部按钮
        {
            const top = NodeUtils.getChildByName(this.prefabNode, 'pet_top');
            const selFlag = NodeUtils.getChildByName(top, 'pet_sel_flag');
            const btns = NodeUtils.getChildByName(top, 'btns').children;

            //当前阶段标志
            const update = () => {
                const pet = MyServer.sdPlayer.petManager.getPet(this.petId);
                if (!pet) {
                    return;
                }
                const config = CEPetWakeStage.getData(pet.wakeLevel);
                if (!config) {
                    return;
                }
                const btn = btns[config.id - 1];
                selFlag.x = btn.x;
                selFlag.y = btn.y;
            };
            update();
            IAsync.on(Pet.TOTAL_EVENT_ID, selFlag, (k: number) => {
                if (k === this.petId) {
                    update();
                }
            });

            //按钮
            for (let i = 0, len = btns.length; i < len; i++) {
                Button.addDefaultListener(btns[i], () => {
                    const pet = MyServer.sdPlayer.petManager.getPet(this.petId);
                    WndPetWakeLevel.open(pet, i + 1);
                }, cc.Button.Transition.COLOR);
            }
        }

        //境界
        {
            const title = NodeUtils.getChildByName(this.prefabNode, 'select_title');
            const tl = title.children[0].getComponent(cc.Label);
            const lv = title.children[1].getComponent(cc.Label);
            const btn = title.children[2];
            const update = () => {
                const pet = MyServer.sdPlayer.petManager.getPet(this.petId);
                if (!pet) {
                    return;
                }
                const petConfig = CDPet.getData(pet.configId);
                if (!petConfig) {
                    return;
                }
                const wakeConfig = CDPetWake.getData(pet.wakeLevel + petConfig.wakeBaseid);
                if (!wakeConfig) {
                    return;
                }
                lv.string = 'Lv.' + wakeConfig.level + '/' + wakeConfig.maxLevel;

                const stageConfig = CDPetWakeStage.getData(wakeConfig.stage);
                if (stageConfig) {
                    let name = LanguageUtils.getV(stageConfig.name);
                    tl.string = stageConfig.name > 0 ? name : '表没名字';
                }
            };
            update();
            IAsync.on(Pet.TOTAL_EVENT_ID, title, (k: number) => {
                if (k === this.petId) {
                    update();
                }
            });

            Button.addDefaultListener(btn, () => {
                SuspendTip.add('功能暂未开放');
            });
        }

        //当前效果
        {
            const ctrl = PetAttributeLayer.initPetScrollView(
                this.prefabNode,
                this.petId,
                (pet: Pet, petConfig: CDPet) => {
                    //当前效果MathID = 觉醒属性ID +觉醒等级
                    let mathId = petConfig.wakeMath + pet.wakeLevel;
                    ctrl.addTitle('当前属性');
                    ctrl.addMath(mathId);
                }
            );
            ctrl.update();
        }

        //消耗
        {
            const base = NodeUtils.getChildByName(this.prefabNode, 'bottom_btns');
            const title = NodeUtils.getChildByName(base, 'title');
            const costBg = NodeUtils.getChildByName(base, 'cost_bg');
            const btn = NodeUtils.getChildByName(base, 'btn_wake');
            const costMap = new HashMap<number, number>();
            const pet = MyServer.sdPlayer.petManager.getPet(this.petId);
            RedSpot.addRedPoint(btn, [E_RedEvent.RedPoint_Pet_Wake_Update], RED_TYPE.common, false, this.petId);
            Button.addDefaultListener(btn, () => {
                const config = CDPet.getData(pet.configId);
                const wakeConfig = CDPetWake.getData(config.wakeBaseid + pet.wakeLevel);
                if (wakeConfig) {
                    this.clickWake();
                } 
                else {
                    console.error('觉醒math配置数据未找到:' + (config.wakeBaseid + pet.wakeLevel));
                    SuspendTip.add(LanguageUtils.getV(461));
                }
            });

            const update = () => {
                if (!pet) {
                    return;
                }
                let enough = true;
                const config = CDPet.getData(pet.configId);
                const wakeConfig = CDPetWake.getData(config.wakeBaseid + pet.wakeLevel);
                const costItemNum = wakeConfig ? wakeConfig.costNum : null;
                const costItemID = wakeConfig ? wakeConfig.costItem : null;
                const itemConfig = CDItem.getData(costItemID);
                if (itemConfig) {
                    costMap.clear();
                    costMap.put(costItemID, costItemNum);
                    PetAttributeLayer.initCost(base, this.petId, costMap);

                    //道具不足
                    const count = MyServer.sdPlayer.getItemNum(costItemID);
                    if (count < costItemNum) {
                        enough = false;
                    }
                }
                else {
                    costBg.active = false;
                    title.active = false;
                }
                btn.gray = !enough || !itemConfig;
            };
            update();
            IAsync.on(Pet.TOTAL_EVENT_ID, base, (k: number) => {
                if (k === this.petId) {
                    update();
                }
            });
        }
    }


    /**
     * 觉醒
     */
    protected clickWake(): void {
        IAsync.on(Proto.reqPetWake(this.petId), this, (code: number, _, level: number) => {
            if (code === 0) {
                SuspendTip.add('宠物觉醒到' + level + '级');
                AudioMgr.play('pet_change', null, false, E_Consts.EFFGROUP);
            }
            else if (code === 2) {
                SuspendTip.add('宠物已达到最高觉醒等级');
            }
            return true;
        });
    }
}