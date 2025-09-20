import { E_GameBaseAttr } from "../../data/defs/com/E_GameBaseAttr";
import { E_EquipPos } from "../../data/defs/equip/E_EquipPos";
import { CDEquipment } from "../../data/excel/CDEquipment";
import { CDPetRank } from "../../data/excel/CDPetRank";
import { CDSkill } from "../../data/excel/CDSkill";
import { CDSkillEffect } from "../../data/excel/CDSkillEffect";
import { MyServer } from "../../data/MyServer";
import { Equip } from "../../data/struct/Equip";
import { Pet } from "../../data/struct/Pet";
import { Player } from "../../data/struct/Player";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { skillDetailUtil } from "../talent/skillDetailUtil";



/**
 * 页面工具-描述
 */
export abstract class WndDescUtils {

    /**部位描述 */
    private static readonly POS_DESC = [
        '',
        '头盔',
        '项链',
        '戒指',
        '衣服',
        '手套',
        '武器',
        '副手',
        '鞋子',
    ];


    /**品质描述 */
    private static readonly ATTR_DESC = [
        '',
        '物理攻击',
        '火焰攻击',
        '冰冻攻击',
        '闪电攻击',
        '物理抗性',
        '火焰抗性',
        '冰冻抗性',
        '闪电抗性',
        '生命',
        '魔法 ',
        '普攻急速 ',
        '急速',
        '精准',
        '连击',
        '闪避',
        '暴击',
        '韧性',
        '格挡',
        '暴击伤害',
        '生命恢复',
        '魔法恢复',
        '连击恢复',
        '闪避恢复',
        '暴击恢复',
        '格挡恢复',
        '物理攻击百分比加成',
        '火焰攻击百分比加成',
        '冰冻攻击百分比加成',
        '闪电攻击百分比加成',
        '生命百分比加成',
        '魔法值百分比加成 ',
        '生命恢复加成',
        '魔法恢复加成',
        '连击恢复加成',
        '闪避恢复加成',
        '暴击恢复加成',
        '格挡恢复加成'
    ];

    /**
    * 获取位置描述
    * @param quality 
    */
    public static getPosDesc(pos: E_EquipPos): string {
        return this.POS_DESC[pos] || '神秘';
    }

    /**
     * 获取属性名称描述
     * @param idx 
     * @returns 
     */
    public static getAttrDesc(idx: E_GameBaseAttr): string {
        return this.ATTR_DESC[idx] || '神秘';
    }

    /**
    * 获取技能描述
    * @param skill 
    */
    public static getSkillDesc(skill: number | CDSkill, skillLv: number): string {
        if (!(skill instanceof CDSkill)) {
            skill = CDSkill.getData(skill);
            if (!skill) {
                return '未知技能描述：';
            }
        }
        if (!skill) {
            return '';
        }
        let des = LanguageUtils.getV(skill.note);
        des = skillDetailUtil.getSkillDes(skill.noteParam, skillLv, des);
        return des;
    }


    /**
     * 装备技能描述
     * @param equip 
     */
    public static getEquipSkillDesc(equip: Equip | number, skillConfig?: CDSkill): string {
        if (!(equip instanceof Equip)) {
            equip = MyServer.sdPlayer.equipManager.getEquip(equip);
        }
        if (!equip) {
            return '';
        }

        const equipConfig = CDEquipment.getData(equip.configId);
        if (!equipConfig) {
            return '';
        }

        if (!skillConfig) {
            skillConfig = CDSkill.getData(equipConfig.skill);
        }

        if (!skillConfig) {
            return '';
        }


        let des = LanguageUtils.getV(skillConfig.note);
        des = skillDetailUtil.getSkillDes(skillConfig.noteParam, 1, des);
        return des;
    }


    /**
     * 宠物技能描述
     * @param pet 
     * @param skillConfig 
     * @returns 
     */
    public static getPetSkillDesc(pet: Pet, skillConfig: CDSkill): string {
        if (!pet || !skillConfig) {
            return '';
        }
        const levelConfig: CDPetRank = CDPetRank.getData(pet.evolutionLevel);
        const lv = levelConfig ? levelConfig.mainSkillLv : 1;
        const des = skillDetailUtil.getSkillDes(skillConfig.noteParam, lv, LanguageUtils.getV(skillConfig.note));
        return des;
    }


    /**
     * 获取技能效果描述
     * @param effectConfigId 
     */
    public static getSkillEffectDesc(effectConfigId: number): string {
        if (effectConfigId) {
            const config = CDSkillEffect.getData(effectConfigId);
            if (config) {
                const desc = LanguageUtils.getV(config.effectNote);
                return desc;
            }
        }
        return null;
    }
}