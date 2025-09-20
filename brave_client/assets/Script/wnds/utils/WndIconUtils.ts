import { CDItem } from "../../data/excel/CDItem";
import { E_CDMath } from "../../data/excel/CDMath";
import { CDMission } from "../../data/excel/CDMission";
import { CDPet } from "../../data/excel/CDPet";
import { CDSkill } from "../../data/excel/CDSkill";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { E_PetPos } from "../../data/defs/pet/E_PetPos";
import { E_PetRare } from "../../data/defs/pet/E_PetRare";
import { E_PetType } from "../../data/defs/pet/E_PetType";
import { Pet } from "../../data/struct/Pet";
import { CDUnit } from "../../data/excel/CDUnit";


/**
 * 页面工具-icon
 */
export abstract class WndIconUtils {


    /**
     * 获取宠物位置图标
     * @param pos 
     */
    public static getPetPosIcon(pos: E_PetPos): string {
        return 'com_res/battle_pos/' + pos;
    }


    /**
     * 获取宠物稀有度图标
     * @param pos 
     */
    public static getPetRareIcon(rare: E_PetRare): string {
        return 'com_res/rare_types/' + rare;
    }


    /**
    * 获取宠物类型图标
    * @param pos 
    */
    public static getPetTypeIcon(pt: E_PetType): string {
        return 'com_res/attack_type/' + pt;
    }

    /**
    * 获取战斗Buff图标
    * @param id 
    */
    public static getBattleBuffIcon(id: number): string {
        return 'com_res/battle_buff/' + id;
    }



    /**
     * 获取宠物头像图标（大的）
     * @param pet 
     * @returns 
     */
    public static getPetHeadIcon(pet: Pet | number | CDPet): string {
        let config: CDPet = null;
        if (pet instanceof Pet) {
            config = CDPet.getData(pet.configId);
        }
        else if (pet instanceof CDPet) {
            config = pet;
        }
        else {
            config = CDPet.getData(pet);
        }

        if (config) {
            const url = 'com_res/pet_head/' + config.head;
            return url;
        }

        return 'com_res/pet_head/10001';
    }

    /**
     * 获取怪物头像图标（大的）
     * @param pet 
     * @returns 
     */
    public static getMosterHeadIcon(unitID: number): string {
        let unitData = CDUnit.getData(unitID);
        if (unitData) {
            //暂时没有怪物图片
            return 'com_res/monster_head/' + unitData.icon;
        }
        return 'com_res/monster_head/10001';

    }


    /**
     * 获取宠物图标
     * @param pet 
     * @returns 
     */
    public static getPetIcon(pet: Pet | number | CDPet): string {
        let config: CDPet = null;
        if (pet instanceof Pet) {
            config = CDPet.getData(pet.configId);
        }
        else if (pet instanceof CDPet) {
            config = pet;
        }
        else {
            config = CDPet.getData(pet);
        }

        if (config) {
            const url = 'com_res/icons/' + config.icon;
            return url;
        }

        return 'com_res/icon/10001';
    }

    /**
     * 获取试炼塔信息属性图标
     * @param index 
     * @returns 
     */
    public static getTrialStageInfoIconUrl(id: number): string {
        return 'com_res/monster_attrIcon/' + id;
    }


    /**
     * 获取属性图标
     * @param index 
     * @returns 
     */
    public static getMissionIconUrl(config: CDMission): string {

        return config.icon;
    }

    /**
     * 获取属性图标
     * @param index 
     * @returns 
     */
    public static getMathIconUrl(index: E_CDMath): string {



        return '';
    }


    /**
     * 进阶图标
     * @param level 
     */
    public static getEvolutionUrl(level: number): string {
        return '';
    }


    /**
    * 技能图标
    * @param level 
    */
    public static getSkillIconUrl(skillId: number): string {
        const config = CDSkill.getData(skillId);
        if (config) {
            return 'com_res/skill/' + config.icon;
        }

        return '';
    }


    /**
     * 获取玩家头像图标
     * @param iconIndex 
     * @returns 
     */
    public static getPlayerHeadIconUrl(iconIndex: number): string {
        if (iconIndex === 0) {
            return 'images/shezhi/toux_01';
        }
        let petHeadID = CDPet.getData(iconIndex).head;
        return 'com_res/pet_head/' + petHeadID; //TODO
    }

    /**
     * 获取天赋图标
     * @param iconIndex 
     * @returns 
     */
    public static getTalentIcon(iconIndex: number): string {
        return 'com_res/talent_icon/' + iconIndex; //TODO
    }


    /**
 * 获取祝福图标
 * @param iconIndex 
 * @returns 
 */
    public static getPrayIcon(iconIndex: number): string {
        return 'com_res/pray/' + iconIndex;
    }



    /**
     * item表的icon路径
     * @param config 
     */
    public static getItemIconUrl(config: number | CDItem): string {
        let itemConfig: CDItem = null;
        let url: string = '';

        if (config instanceof CDItem) {
            itemConfig = config;
        }
        else {
            itemConfig = CDItem.getData(config);
        }

        if (itemConfig) {
            switch (itemConfig.itemType) {
                case E_ItemType.Equip:
                    url = 'com_res/equip_icon/' + itemConfig.icon;
                    break;

                case E_ItemType.Pet:
                    url = this.getPetIcon(config as number);
                    break;

                default:
                    url = 'com_res/icons/' + itemConfig.icon;
                    break;
            }
        }

        return url;
    }
}