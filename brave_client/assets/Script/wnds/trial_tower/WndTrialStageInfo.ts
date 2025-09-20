import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDStage } from "../../data/excel/CDStage";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";

import { Loader } from "../../api/io/Loader";
import { CDDrop } from "../../data/excel/CDDrop";
import { CDMathx } from "../../data/excel/CDMathx";
import { CDMonster } from "../../data/excel/CDMonster";
import { CDSkill } from "../../data/excel/CDSkill";
import { CDUnit } from "../../data/excel/CDUnit";
import { CEDrop } from "../../data/excel_extend/CEDrop";
import { MyServer } from "../../data/MyServer";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { WndDescUtils } from "../utils/WndDescUtils";
import { WndIconUtils } from "../utils/WndIconUtils";
/**
 * 试练塔-关卡信息
 */
export class WndTrialStageInfo extends PrefabUIWnd {

    /**关卡id */
    private stageId: number = 0;

    /**基础信息图片名列表*/
    private attrInfoList: any[] =
        [{ name: 1212001, attrName: 'phyAtk' }, { name: 1212002, attrName: 'fireAtk' },
        { name: 1212003, attrName: 'iceAtk' }, { name: 1212004, attrName: 'lightAtk' },
        { name: 1212005, attrName: 'phyDef' }, { name: 1212006, attrName: 'fireDef' },
        { name: 1212007, attrName: 'iceDef' }, { name: 1212008, attrName: 'lightDef' }];

    /**
     * 初始化窗体
     */
    public init(stageId: number): void {
        this.stageId = stageId;
        this.loadUIPrefab('trial_tower/trial_stage_info');
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        NodeUtils.touchNodesOutside([node], this);

        // title
        {
            const title = NodeUtils.getChildByName(node, 'biaoti')
            title.getComponent(cc.Label).string = LanguageUtils.getV(485);
        }



        this.setMonsterInfo();
    }

    //信息设置
    private setMonsterInfo() {

        const content = NodeUtils.getChildByName(this.prefabUINode, "content");
        const infoNode = NodeUtils.getChildByName(this.prefabUINode, "infoNode");
        let stageDt = CDStage.getData(this.stageId);
        //创建Boss信息
        const boosID = stageDt.boss;
        const monsters = stageDt.monsters;
        let bossInfoNode = cc.instantiate(infoNode);
        content.addChild(bossInfoNode);
        this.setBossInfo(boosID, bossInfoNode, 'boss');

        //创建小怪信息
        if (monsters) {
            for (let i = 0; i < monsters.length; ++i) {

                let monsterInfoNode = cc.instantiate(infoNode);
                content.addChild(monsterInfoNode);
                this.setBossInfo(monsters[i], monsterInfoNode, 'monster');
            }
        }

        this.initReward(this.stageId);


    }


    //信息设置
    private setBossInfo(bossID: number, node: cc.Node, type: string) {
        const monsterConfig = CDMonster.getData(bossID);
        const unitConfig = CDUnit.getData(monsterConfig.unitID);
        const attrConfig = CDMathx.getData(bossID);
        const activeSkillConfig = CDSkill.getData(unitConfig.activeSkill[0]);
        const passiveSkillConfig = CDSkill.getData(unitConfig.passiveSkill[0]);
        const boosName = NodeUtils.getChildByName(node, 'name1');
        const boosName1 = NodeUtils.getChildByName(node, 'name2');
        const head1 = NodeUtils.getChildByName(node, 'head1');
        Loader.loadDynamicSprite(head1, WndIconUtils.getMosterHeadIcon(monsterConfig.unitID));
        boosName.getComponent(cc.Label).string = LanguageUtils.getV(unitConfig.name);
        boosName1.getComponent(cc.Label).string = type == 'boss' ? LanguageUtils.getV(486) : LanguageUtils.getV(487);
        const attrNode = NodeUtils.getChildByName(this.prefabUINode, 'attrBg');
        const boos_layout = NodeUtils.getChildByName(node, 'boos_layout');
        const boss_activeSkill = NodeUtils.getChildByName(node, 'boss_activeSkill');
        const boss_passiveSkill = NodeUtils.getChildByName(node, 'boss_passiveSkill');
        boss_activeSkill.active = activeSkillConfig ? true : false;
        boss_passiveSkill.active = passiveSkillConfig ? true : false;
        if (activeSkillConfig) {
            boss_activeSkill.getComponent(cc.RichText).string = LanguageUtils.getV(activeSkillConfig.name) + ':' + WndDescUtils.getSkillDesc(activeSkillConfig, monsterConfig.activeSkillLv);
        }
        if (passiveSkillConfig) {
            boss_passiveSkill.getComponent(cc.RichText).string = LanguageUtils.getV(passiveSkillConfig.name) + ':' + WndDescUtils.getSkillDesc(passiveSkillConfig, monsterConfig.passiveSkillLv);
        }


        //属性列表
        for (let i = 0; i < this.attrInfoList.length; ++i) {
            let node = cc.instantiate(attrNode);
            let attrsp = node.getChildByName('attr_sp');
            let attrNum = node.getChildByName('attr_num');
            Loader.loadDynamicSprite(attrsp, WndIconUtils.getTrialStageInfoIconUrl(this.attrInfoList[i].name));
            attrNum.getComponent(cc.Label).string = attrConfig[this.attrInfoList[i].attrName];
            boos_layout.addChild(node);
            node.active = true;
        }
        node.active = true;
    }

    //初始化奖励列表
    private initReward(stageId: number) {
        const content_reward = NodeUtils.getChildByName(this.prefabUINode, 'content_reward');;
        const title2 = NodeUtils.getChildByName(this.prefabUINode, 'title2');;
        let icon = NodeUtils.getChildByName(this.prefabUINode, 'icon');
        title2.getComponent(cc.Label).string = LanguageUtils.getV(488);
        let data = CDStage.getData(stageId);
        let dropId = data.bossReward; //掉落ID
        let dorpList: CDDrop[] = [];
        CEDrop.getPossibleDropConfigList(MyServer.sdPlayer, dropId, dorpList)
        //创建ICON
        for (let i = 0; i < dorpList.length; i++) {
            let item = cc.instantiate(icon);
            item.active = true;
            content_reward.addChild(item);
            ComItemNodeUtils.updateInfo(dorpList[i].itemType, dorpList[i].itemid, item, undefined, 0, false, true, dorpList[i].num);
        }
    }




}