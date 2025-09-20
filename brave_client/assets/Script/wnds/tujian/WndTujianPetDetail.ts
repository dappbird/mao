
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDPet } from "../../data/excel/CDPet";
import { CDSkill } from "../../data/excel/CDSkill";
import { CDUnit } from "../../data/excel/CDUnit";
import { MyServer } from "../../data/MyServer";
import { SDPet } from "../../data/server/SDPet";
import { Pet } from "../../data/struct/Pet";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { skillDesType, WndskillDetail } from "../pet/WndskillDetail";
import { WndIconUtils } from "../utils/WndIconUtils";
import { WndTujianTool } from "./WndTujianTool";

/**npc详情 */
export class WndTujianPetDetail extends PrefabUIWnd {
    /**展示数据 */
    showDt: any;
    /**宠物奖励 */
    rewardArr: number[];
    /**领取完奖励回调 */
    cb: Function;
    /**初始化 */
    public init(data: any, rewardArr: number[], cb?: Function): void {
        if (!data) {
            this.close();
            return;
        }
        this.showDt = data;
        this.rewardArr = rewardArr;
        this.cb = cb;
        this.loadUIPrefab('tujian/tujianPetDetail')
    }

    /**UI初始化 */
    protected initPrefabUI(node: cc.Node) {
        NodeUtils.touchNodesOutside([node], this);
        this.initUI();
    }

    /**获取配置 */
    private getPetConfigData(): any {
        if (typeof this.showDt === 'number') {
            let d = CDPet.getData(this.showDt)
            return d;
        } else if (this.showDt instanceof Pet) {
            let configID = this.showDt.configId;
            let d = CDPet.getData(configID)
            return d;
        } else if (this.showDt instanceof CDUnit) {
            return this.showDt;
        }
        return null;
    }


    /**UI初始化 */
    private initUI() {
        let config = this.getPetConfigData();
        let pet_name = NodeUtils.getChildByName(this.prefabUINode, 'pet_name');
        pet_name.getComponent(cc.Label).string = LanguageUtils.getV(config.name);
        let pet_icon = NodeUtils.getChildByName(this.prefabUINode, 'pet_icon');
        let isUnit = (config instanceof CDUnit);
        pet_icon.scale = isUnit ? 1.5 : 1;
        let path = isUnit ? WndIconUtils.getMosterHeadIcon(config.id) : WndIconUtils.getPetHeadIcon(config);
        Loader.loadDynamicSprite(pet_icon, path);
        //类型属性
        {
            const icons = NodeUtils.getChildByName(this.prefabUINode, 'types').children;
            const words = NodeUtils.getChildByName(this.prefabUINode, 'type_words').children;
            for (let i = 0, len = icons.length; i < len; i++) {
                words[i].active = icons[i].active = (i + 1) === config.petType;
            }
        }

        //位置属性
        {
            let poss = NodeUtils.getChildByName(this.prefabUINode, 'poss');
            let pos_words = NodeUtils.getChildByName(this.prefabUINode, 'pos_words');
            poss.active = config.position ? true : false;
            pos_words.active = config.position ? true : false;
            if (config.position) {
                const icons = poss.children;
                const words = pos_words.children;
                for (let i = 0, len = icons.length; i < len; i++) {
                    words[i].active = icons[i].active = (i + 1) === config.position;
                }
            }

        }
        //技能
        {
            let layout = NodeUtils.getChildByName(this.prefabUINode, 'skillLayout');
            let icon = NodeUtils.getChildByName(this.prefabUINode, 'icon');
            let passiveSkill = config.passiveSkill;
            let nomarlSkill = config.nomarlSkill;
            let activeSkill = config.activeSkill;
            let data = null;
            let type: skillDesType = null;
            if (config instanceof CDPet) {
                data = SDPet.getPetByConfigId(MyServer.sdPlayer, config.id);
                type = skillDesType.pet;
            } else if (config instanceof CDUnit) {
                type = skillDesType.monster;
            }
            let setIcon = (config) => {
                let newNode = NodeUtils.instantiate(icon);
                let skillDt = CDSkill.getData(config);
                newNode.children[0].getComponent(cc.Label).string = skillDt ? LanguageUtils.getV(skillDt.name) : '';
                Loader.loadDynamicSprite(newNode, WndIconUtils.getSkillIconUrl(config));
                Button.addDefaultListener(newNode, () => {
                    WndskillDetail.open(newNode, skillDt, type, data, true);
                })
                newNode.active = true;
                newNode.parent = layout;
            }
            let addSkillIcon = (skillConfig) => {
                if (typeof skillConfig === 'number') {
                    setIcon(skillConfig);
                } else {
                    for (let i = 0; i < skillConfig.length; ++i) {
                        if (skillConfig[i] <= 0) {
                            continue;
                        }
                        setIcon(skillConfig[i]);
                    }
                }

            }
            if (passiveSkill && passiveSkill.length > 0) {
                addSkillIcon(passiveSkill);
            }
            if (activeSkill && activeSkill.length > 0) {
                addSkillIcon(activeSkill);
            }
            if (nomarlSkill) {
                addSkillIcon(nomarlSkill);
            }

        }
        let title = NodeUtils.getChildByName(this.prefabUINode, 'title');
        title.getComponent(cc.Label).string = LanguageUtils.getV(701);
        //背景故事
        {
            let desc_bg = NodeUtils.getChildByName(this.prefabUINode, 'desc_bg');
            desc_bg.children[0].getComponent(cc.Label).string = LanguageUtils.getV(811);
            desc_bg.children[1].getComponent(cc.Label).string = LanguageUtils.getV(config.desc);
        }

        /**获取奖励 */
        {
            //图鉴领奖励
            if (this.rewardArr && this.rewardArr.length > 0) {
                let zhuangbei_zhuangshi_02 = NodeUtils.getChildByName(this.prefabUINode, 'zhuangbei_zhuangshi_02');
                let jihuo_lb = NodeUtils.getChildByName(zhuangbei_zhuangshi_02, 'jihuo_lb');
                jihuo_lb.getComponent(cc.Label).string = LanguageUtils.getV(812);
                WndTujianTool.setTujianRewardNodeState(this.rewardArr, zhuangbei_zhuangshi_02, this.cb)
            }
        }

    }
}



