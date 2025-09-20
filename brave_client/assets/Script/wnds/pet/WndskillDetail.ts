

import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDPetRank } from "../../data/excel/CDPetRank";
import { CDSkill } from "../../data/excel/CDSkill";
import { MyServer } from "../../data/MyServer";
import { Pet } from "../../data/struct/Pet";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndDescUtils } from "../utils/WndDescUtils";

/**技能描述类型 */
export enum skillDesType {
    pet,
    player,
    monster,
}

/**
 * 技能描述
 */
export class WndskillDetail extends PrefabUIWnd {
    targetNode: cc.Node;
    skillConfig: CDSkill;
    /**显示在顶部 */
    top: boolean;
    petDt: Pet;
    skillType: skillDesType;



    /**
     * 初始化窗体
     */
    public init(btn: cc.Node, skillConfig: CDSkill, skillType: skillDesType, petDt: Pet, top?: boolean): void {
        this.setAutoMask(false);
        this.targetNode = btn;
        this.skillConfig = skillConfig;
        this.petDt = petDt;
        this.skillType = skillType;
        this.top = top;
        this.loadUIPrefab('ui/skillDetail');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        let wpos = this.targetNode.parent.convertToWorldSpaceAR(this.targetNode.getPosition());
        let nps = node.parent.convertToNodeSpaceAR(wpos);
        if (this.top) {
            node.setPosition(nps.x - node.children[0].width / 2, nps.y + this.targetNode.height / 2);
        } else {
            node.setPosition(nps.x + this.targetNode.width / 2, nps.y + this.targetNode.height / 2);
        }
        NodeUtils.touchNodesOutside([node], this);
        let label = NodeUtils.getChildByName(node, 'lb');
        let lv: number = null;;
        if (this.skillType === skillDesType.pet) {
            let levelConfig: CDPetRank = CDPetRank.getData(this.petDt ? this.petDt.evolutionLevel : 1);
            lv = levelConfig ? levelConfig.mainSkillLv : 1;
        } else if (this.skillType === skillDesType.player) {
            lv = MyServer.sdPlayer.talent.getTalentLevel(this.skillConfig.id);
        } else if (this.skillType === skillDesType.monster) {
            lv = 1;
        }
        let skillDes = WndDescUtils.getSkillDesc(this.skillConfig.id, lv);
        label.getComponent(cc.RichText).string = skillDes;

    }
}