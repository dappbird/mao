import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { CDLordTalent } from "../../data/excel/CDLordTalent";
import { CDMath } from "../../data/excel/CDMath";
import { CDSkill } from "../../data/excel/CDSkill";
import { CDSkillEffect } from "../../data/excel/CDSkillEffect";
import { E_ProtoTalent } from "../../data/defs/lord/E_ProtoTalent";
import { E_TalentConfig } from "../../data/defs/lord/E_TalentConfig";
import { MyServer } from "../../data/MyServer";
import { SDTalent } from "../../data/server/SDTalent";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndDescUtils } from "../utils/WndDescUtils";
import { skillDetailUtil } from "./skillDetailUtil";
import { Spine } from "../../api/nodes/Spine";

//描述数据接口
interface desDt {
    title: string;
    skillUseStr: string;
    skillState: string;
}

export default class WndtalentDetail extends PrefabUIWnd {
    private info: any;  //技能信息
    upgradeBtn: cc.Node;
    upgradeLb: cc.Node;
    content: cc.Node;
    clickCtr: boolean = true; //点击控制
    /**配置 */
    lordTalentConfig: CDLordTalent = null;
    iconSp: Spine = null;


    /**
     * 初始化窗体
     */
    public init(info): void {
        this.loadUIPrefab('tianfu/WndtalentDetail');
        this.info = info;
        this.lordTalentConfig = CDLordTalent.getData(this.info.id);
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        NodeUtils.touchNodesOutside([node], this);

        //技能图标设置
        let iconBG = NodeUtils.getChildByName(node, 'iconBg_sp');
        Loader.loadDynamicSprite(NodeUtils.getChildByName(node, 'icon'), this.info.iconPath);
        Loader.loadDynamicSprite(iconBG, this.info.iconBgPath);
        Spine.createAsync('jihuofaguang/jihuofaguang', (sp: Spine) => {
            if (!sp) {
                return;
            }
            sp.zIndex = 1;
            sp.name = 'sp';
            this.iconSp = sp;
            iconBG.addChild(sp);
        }, iconBG);
        /**天赋配置 */
        let talentConfig = this.lordTalentConfig;
        let skillConfig = CDSkill.getData(talentConfig ? talentConfig.skillid : 105);

        //名称
        let talent_name = NodeUtils.getChildByName(this.prefabUINode, 'talent_name');
        let name = skillConfig ? LanguageUtils.getV(skillConfig.name) : '暂时没数据';
        talent_name.getComponent(cc.Label).string = name;

        //类型
        let talent_type = NodeUtils.getChildByName(this.prefabUINode, 'talent_type');
        let talentType = talentConfig.skillType;
        let typeStr = talentType == 1 ? LanguageUtils.getV(655) : LanguageUtils.getV(656);
        talent_type.getComponent(cc.Label).string = typeStr;
        //冷却时间
        let talent_cool = NodeUtils.getChildByName(this.prefabUINode, 'talent_cool');
        let coolNum = skillConfig ? +(skillConfig.cooldown / 1000) : 0;
        let coolStr = coolNum <= 0 ? LanguageUtils.getV(666) : LanguageUtils.getV(657).replace('%s', coolNum.toFixed(1));
        talent_cool.getComponent(cc.Label).string = coolStr;
        //升级
        this.upgradeBtn = NodeUtils.getChildByName(this.prefabUINode, 'guide_button_c');
        this.upgradeLb = NodeUtils.getChildByName(this.prefabUINode, 'upgradeLb');
        this.upgradeLb.getComponent(cc.Label).string = LanguageUtils.getV(662);
        Button.addDefaultListener(this.upgradeBtn, () => {
            if (!this.clickCtr) {
                return;
            }
            this.clickCtr = false;
            const have = SDTalent.getUnUseTalentPoint(MyServer.sdPlayer);
            const cost = SDTalent.getTalentLevelUpCost(MyServer.sdPlayer, this.info.id);
            if (cost > have) {
                SuspendTip.add('天赋点不足');
                this.clickCtr = true;
                return;
            }
            this.upgrade();
        })
        this.content = NodeUtils.getChildByName(this.prefabUINode, "content");
        this.initSkillDes();
        this.updateInfo();
    }

    //初始化技能描述
    initSkillDes() {
        let skillConfig = CDSkill.getData(this.lordTalentConfig.skillid ? this.lordTalentConfig.skillid : 105)//(talentConfig.skillid);//没配技能ID  随便用一个
        let curStateDes_bg = NodeUtils.getChildByName(this.prefabUINode, "curStateDes_bg");
        let maxLv = SDTalent.getTalentSkillMaxLevel(this.info.id);
        let curLv = MyServer.sdPlayer.talent.getTalentLevel(this.info.id);
        /** 是否显示下一个效果技能描述*/
        let isshowNextState = (curLv <= 0 || curLv >= maxLv) ? false : true;

        let curMathId = this.lordTalentConfig.math + curLv ? this.lordTalentConfig.math + curLv : 101; //暂时没数据
        let curMathConfig: CDMath = CDMath.getData(curMathId);  //当前等级的数值表
        let nextMathConfig: CDMath = CDMath.getData(curMathId + 1); //下一等级的数值表
        let isAbilityID = this.info.id == E_TalentConfig.MiddleTalentID //是否是能力值Icon
        /** 能力值的技能效果描述*/
        let setAbilityStr = (curMathConfig: CDMath): string => {
            if (isAbilityID) {
                /**描述索引 */
                let countNum = -1;
                let curMathStr = '';
                Object.keys(curMathConfig).forEach((key) => {
                    countNum++;
                    if (curMathConfig[key] > 0 && key !== 'id') {
                        curMathStr += (WndDescUtils.getAttrDesc(countNum) + '+' + curMathConfig[key] + '、');
                    }
                });
                curMathStr = curMathStr.slice(0, -1);
                return curMathStr;
            }
            return '';
        }
        let curAbilityMathStr: string = setAbilityStr(curMathConfig);
        let nextAbilityMathStr: string = setAbilityStr(nextMathConfig);
        /**无 */
        let noneKeyStr = LanguageUtils.getV(5200801);

        //技能消耗描述
        let skillUseNum: number = skillConfig.manaCost + skillConfig.manaCostGrow * (curLv - 1);
        let curSkillUseStr: string = LanguageUtils.getV(660) + skillUseNum;

        //当前等级效果描述
        let skillDes = WndDescUtils.getSkillDesc(skillConfig, curLv);
        let curSkillState: string = (isAbilityID ? curAbilityMathStr : skillDes);
        curSkillState = curSkillState.length > 0 ? curSkillState : noneKeyStr;

        //下一级技能效果描述
        let nextSkillDes: string = WndDescUtils.getSkillDesc(skillConfig, curLv + 1);;
        let nextSkillState: string = (isAbilityID ? nextAbilityMathStr : nextSkillDes);
        nextSkillState = nextSkillState.length > 0 ? nextSkillState : noneKeyStr;

        let desDtList: desDt[] = [{//当前级数据
            title: LanguageUtils.getV(658),
            skillUseStr: curSkillUseStr,
            skillState: LanguageUtils.getV(661) + curSkillState,

        }, {//下一级数据
            title: LanguageUtils.getV(659),
            skillUseStr: curSkillUseStr,
            skillState: LanguageUtils.getV(661) + nextSkillState,

        }]

        //设置描述文本
        if (this.content.children.length <= 0) {
            for (let i = 0; i < desDtList.length; ++i) {
                if (!isshowNextState) {
                    if (i == desDtList.length - 1) {
                        break;
                    }
                }
                let curStateNode = cc.instantiate(curStateDes_bg);
                curStateNode.active = true
                this.content.addChild(curStateNode);
                this.updateDesComInfo(curStateNode, desDtList[i]);
            }
        } else {
            for (let i = 0; i < this.content.children.length; ++i) {
                let child = this.content.children[i];
                if (!isshowNextState) {
                    if (i == this.content.children.length - 1) {
                        child.active = false;
                        break;
                    }
                } else {
                    if (this.content.children.length <= 1) {
                        let curStateNode = cc.instantiate(curStateDes_bg);
                        curStateNode.active = true
                        this.content.addChild(curStateNode);
                    }
                }
                this.updateDesComInfo(child, desDtList[i]);
            }
        }
    }

    /**设置描述文本信息
     * 
     * @param node  目标节点
     * @param desDt 描述数据
     * @param curLv 技能等级
     */
    updateDesComInfo(node: cc.Node, desDt: desDt) {
        let skillState_lb = node.getChildByName('skillState_lb');
        let state_title = node.getChildByName('state_title');
        let skillUse_lb = node.getChildByName('skillUse_lb');
        state_title.getComponent(cc.Label).string = desDt.title;
        skillUse_lb.getComponent(cc.Label).string = desDt.skillUseStr;
        skillState_lb.getComponent(cc.RichText).string = desDt.skillState;
    }


    //更新等级 及天赋点数据
    updateInfo() {
        //技能等级设置
        let maxLv = SDTalent.getTalentSkillMaxLevel(this.info.id);
        let curLv = MyServer.sdPlayer.talent.getTalentLevel(this.info.id);
        let lvLb = NodeUtils.getChildByName(this.prefabUINode, 'lv_lb');
        lvLb.getComponent(cc.Label).string = curLv + '/' + maxLv;
        let isShowBtn = curLv >= maxLv ? false : true;
        this.upgradeBtn.active = isShowBtn;
        this.upgradeLb.active = isShowBtn;
        //天赋点
        let lvUse_lb = NodeUtils.getChildByName(this.prefabUINode, 'lvUse_lb');
        const haveTalentNum = SDTalent.getUnUseTalentPoint(MyServer.sdPlayer); //当前天赋点
        const cost = SDTalent.getTalentLevelUpCost(MyServer.sdPlayer, this.info.id); //当前等级消耗
        lvUse_lb.getComponent(cc.Label).string = LanguageUtils.getV(652) + cost + '/' + haveTalentNum;
    }

    /**
     * 升级
     */
    private upgrade(): void {
        IAsync.on(Proto.reqTalentLevelUp(this.info.id), this, (code) => {
            if (E_ProtoTalent.Success === code) {
                this.updateInfo();
                this.initSkillDes();
                this.iconSp.play('jihuofaguang', false, 1, true);
                SuspendTip.add('升级成功');
            } else if (E_ProtoTalent.Active === code) {
                SuspendTip.add('已激活');
            } else if (E_ProtoTalent.TalentPointNotEnough === code) {
                SuspendTip.add('天赋点不足');
            } else if (E_ProtoTalent.PreSKillLevelNotEnough === code) {
                SuspendTip.add('前置技能等级不足');
            } else if (E_ProtoTalent.MSkillLvlNotEnough === code) {
                SuspendTip.add('能力值等级不足');
            }
            this.clickCtr = true;
            return true;
        });
    }


}