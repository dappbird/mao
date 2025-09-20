import { AudioMgr } from "../../../api/audio/AudioMgr";
import { IAsync } from "../../../api/event/IAsync";
import { Loader } from "../../../api/io/Loader";
import { NodeUtils } from "../../../api/nodes/utils/NodeUtils";
import { HashMap } from "../../../api/struct/HashMap";
import { ApiUtils } from "../../../api/utils/ApiUtils";
import { E_Consts } from "../../../consts/Consts";
import { CDItem } from "../../../data/excel/CDItem";
import { CDPet } from "../../../data/excel/CDPet";
import { CDPetRank, E_CDPetRank } from "../../../data/excel/CDPetRank";
import { CDSkill } from "../../../data/excel/CDSkill";
import { MyServer } from "../../../data/MyServer";
import { E_RedEvent } from "../../../data/RedSpot";
import { SDPet } from "../../../data/server/SDPet";
import { Pet } from "../../../data/struct/Pet";
import { Proto } from "../../../proto/Proto";
import { LanguageUtils } from "../../../utils/LanguageUtils";
import { SuspendTip } from "../../com/SuspendTip";
import { WndDescUtils } from "../../utils/WndDescUtils";
import { WndIconUtils } from "../../utils/WndIconUtils";
import { PetAttributeLayer } from "./PetAttributeLayer";


/**
 * 宠物界面-进化
 */
export class PetEvolutionLayer extends cc.Node {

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
        Loader.loadRes('prefabs/pet/pet_evolution', cc.Prefab, (err: any, res: cc.Prefab) => {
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
        const node = this.prefabNode;

        let pet: Pet = null;
        let config: CDPet = null;
        let levelConfig: CDPetRank = null;
        let costMap = new HashMap<number, number>();
        this.setShowCost(this.petId);

        //更新消耗
        {
            const updateCost = () => {
                pet = MyServer.sdPlayer.petManager.getPet(this.petId);
                if (!pet) {
                    return;
                }
                levelConfig = CDPetRank.getData(pet.evolutionLevel);
                if (!levelConfig) {
                    return;
                }
                config = CDPet.getData(pet.configId);

                costMap.clear();
                for (let i = 0; i < 3; i++) {
                    const costItemNum = levelConfig.getAttr(E_CDPetRank.costINum1 + i);
                    if (0 === costItemNum) {
                        continue;
                    }
                    const costItemID = i === 0 ? config.rankItem : config.rankItem2;
                    const itemConfig = CDItem.getData(costItemID);
                    if (!itemConfig) {
                        continue;
                    }
                    costMap.put(costItemID, costItemNum);
                }
            }
            updateCost();
            IAsync.on(Pet.TOTAL_EVENT_ID, node, (k: number) => {
                if (k === this.petId) {
                    updateCost();
                }
            });
        }

        //进化
        PetAttributeLayer.initCostBtn(node, this.petId, costMap, () => {
            this.processEvolution(this.petId);

        }, E_RedEvent.RedPoint_Pet_Evolution_Update);
        //消耗
        PetAttributeLayer.initCost(node, this.petId, costMap);

        //滚动说明列表
        this.initScrollView();
    }


    /**
     * 满级后不显示消耗道具
     * @param petID 
     */
    private setShowCost(petID: number) {
        const pet = MyServer.sdPlayer.petManager.getPet(petID);
        let isMax = SDPet.isPetEvolutionMax(pet);
        let root = this.prefabNode.getChildByName('cost_bg');
        const btn = NodeUtils.getChildByName(this.prefabNode, 'btn_levelup');

        root.active = !isMax;
        if (isMax) {
            btn.gray = true;
            //  Button.removeDefaultListener(btn);
        }
    }

    /**
     * 初始化滚动说明列表
     */
    protected initScrollView(): void {
        const ctrl = PetAttributeLayer.initPetScrollView(
            this.prefabNode,
            this.petId,
            (pet: Pet, petConfig: CDPet) => {
                const lv = petConfig.talentMath + pet.evolutionLevel;
                let nextv = SDPet.isPetEvolutionMax(pet) ? lv : (lv + 1);
                if (lv !== nextv) {
                    ctrl.addTitle('进化属性');
                    ctrl.addMath(lv, nextv);
                }

                ctrl.addTitle('技能进化');

                //技能描述
                const descPrefab = NodeUtils.getChildByName(this.prefabNode, 'skill_desc');
                descPrefab.active = false;

                const desc = NodeUtils.instantiate(descPrefab);
                const chs = desc.children;
                desc.y = 0;
                ctrl.addItems(desc);

                if (lv === nextv) {
                    for (let i = chs.length - 1; i >= 1; i--) {
                        chs[i].active = false;
                    }
                    this.addSkill(chs[0], petConfig.nomarlSkill, pet.evolutionLevel);
                    desc.height = chs[0].height; //layout经常抽风
                }
                else {
                    for (let i = chs.length - 1; i >= 1; i--) {
                        chs[i].active = true;
                    }
                    this.addSkill(chs[0], petConfig.nomarlSkill, pet.evolutionLevel);
                    this.addSkill(chs[3], petConfig.nomarlSkill, pet.evolutionLevel + 1);
                }
            }
        );
        ctrl.update();
    }


    /**
     * 技能
     * @param node 
     * @param skillId 
     * @param level 
     */
    protected addSkill(node: cc.Node, skillId: number, level: number): void {
        const skillConfig = CDSkill.getData(skillId);
        const evolutionConfig = CDPetRank.getData(level);

        const chs = node.children;
        const icon = chs[0];
        const word = icon.children[0].getComponent(cc.Label);
        const namel = chs[1].getComponent(cc.Label);
        const descl = chs[2].getComponent(cc.RichText);

        if (skillConfig) {
            namel.string = LanguageUtils.getV(skillConfig.name);
            let pet = MyServer.sdPlayer.petManager.getPet(this.petId);
            descl.string = WndDescUtils.getPetSkillDesc(pet, skillConfig);
            word.string = LanguageUtils.getV(evolutionConfig.name);
            Loader.loadDynamicSprite(icon, WndIconUtils.getEvolutionUrl(level));
        }
        else {
            namel.string = '未知';
            descl.string = '未知';
            word.string = '神秘';
        }
    }


    /**
    * 进化宠物
    * @param petId 
    */
    protected processEvolution(petId: number): void {
        IAsync.on(Proto.reqPetEvolution(petId), this, (code: number, id: number, level: number) => {
            if (code === 0) {
                SuspendTip.add('恭喜宠物成功进化到' + level + '级');
                AudioMgr.play('pet_change', null, false, E_Consts.EFFGROUP);
            }
            else if (code === 2) {
                SuspendTip.add('宠物已达到最高进化等级');
            }
            this.setShowCost(this.petId);
            return true;
        });
    }
}