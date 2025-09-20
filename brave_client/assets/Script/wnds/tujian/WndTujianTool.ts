import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { E_Quality } from "../../data/defs/com/E_Quality";
import { E_HandBookStatus } from "../../data/defs/hand_book/E_HandBookStatus";
import { CDDrop } from "../../data/excel/CDDrop";
import { CDHandBook } from "../../data/excel/CDHandBook";
import { CDHandBookGlobal } from "../../data/excel/CDHandBookGlobal";
import { MyServer } from "../../data/MyServer";
import { SDDrop } from "../../data/server/SDDrop";
import { HandBook } from "../../data/struct/HandBook";
import { Proto } from "../../proto/Proto";
import { WndGetReward } from "../com/WndGetReward";
import { WndIconUtils } from "../utils/WndIconUtils";
/**图鉴标签 */
export const enum tujianTagType {
    /**宠物 */
    PET,
    /**装备*/
    EQUIP,
    /**怪物*/
    MONSTER,
}

export abstract class WndTujianTool {


    /**设置图鉴奖励图标
     * 
     * @param rewardArr 奖励数据 0 道具ID 1 图鉴ID
     * @param root 奖励ICON根节点
     * @param cb 领取完回调
     */
    public static setTujianRewardNodeState(rewardArr: number[], root: cc.Node, cb?: Function) {
        if (rewardArr && rewardArr.length > 0) {
            let state = MyServer.sdPlayer.handBook.getStatus(rewardArr[1]);
            if (state == E_HandBookStatus.Doing) {
                let zhuangbei_zhuangshi_02 = root;
                let rewardIcon = NodeUtils.getChildByName(zhuangbei_zhuangshi_02, 'rewardicon');
                rewardIcon.zIndex = 1000;
                let iconPath = WndIconUtils.getItemIconUrl(rewardArr[0]);
                Loader.loadDynamicSprite(rewardIcon, iconPath);
                Button.addDefaultListener(rewardIcon, () => {
                    IAsync.on(Proto.reqHandBookReward(rewardArr[1]), this, (code: number, drop, id) => {
                        if (0 === code) {
                            WndGetReward.open(drop);
                            zhuangbei_zhuangshi_02.active = false;
                            if (cb) {
                                cb();
                            }
                        }
                        return true;
                    });
                })
                zhuangbei_zhuangshi_02.active = true;
            }
        }
    }


    /**获取装备图鉴奖励数据
     * 
     * @param itemID 
     */
    public static getEquipRewardDataArr(itemID: number): number[] {
        let config = CDHandBook.datas.getValues();

        for (let i = 0; i < config.length; ++i) {
            if (config[i].itemid == itemID) {
                const drop = SDDrop.create().addPossibleDrop(MyServer.sdPlayer, config[i].reward);
                const itemID = drop.itemMap.getKeys()[0];
                return [itemID, config[i].id];
            }
        }
    }

    /**获取宠物图鉴奖励ID
     * 
     * @param handBookID 图鉴ID
     * @returns 
     */
    public static getPetRewardDataArr(handBookID: number): number[] {
      
        let config = CDHandBook.getData(handBookID);
        const drop = SDDrop.create().addPossibleDrop(MyServer.sdPlayer, config.reward);
        const itemID = drop.itemMap.getKeys()[0];
        return [itemID, config.id];
    }

    /**
     * 获取品质限制列表
     */
    public static getColorList(): number[] {
        //传奇以上品质
        let ColorLimit = CDHandBookGlobal.getData(1).value;
        let arr = [];
        let colorNum = 0;
        for (let i = 1; i < E_Quality.EnumCount; ++i) {
            colorNum += 1;
            if (colorNum > ColorLimit) {
                arr.push(colorNum)
            }
        }
        return arr;
    }


    /**图鉴分类标签红点 */
    public static isShowTagTips(type: tujianTagType) {
        let config: CDHandBook[] = null;
        if (type === tujianTagType.EQUIP) {
            config = this.getEquipHandBookData();
        } else if (type === tujianTagType.MONSTER) {
            config = this.getMonsterHandBookData();
        } else if (type === tujianTagType.PET) {
            config = this.getPetHandBookData();
        }
        for (let i = 0; i < config.length; ++i) {
            let state = this.getHandBookState(config[i].id);
            if (state == E_HandBookStatus.Doing) {
                return true;
            }
        }

        return false;
    }


    /**获取对应部位图鉴数据列表
     * 
     * @param group 分组
     * @returns 
     */
    public static getBookDtByGroup(type: tujianTagType, group: number): CDHandBook[] {
        let array: CDHandBook[] = [];
        let config = null;
        if (type === tujianTagType.EQUIP) {
            config = this.getEquipHandBookData();
        } else if (type === tujianTagType.MONSTER) {
            config = this.getMonsterHandBookData();
        }
        for (let i = 0; i < config.length; ++i) {
            if (config[i].group == group) {
                array.push(config[i]);
            }
        }
        return array;
    }

    /**获取怪物图鉴列表 */
    public static getMonsterHandBookData(): CDHandBook[] {
        let array: CDHandBook[] = [];
        let config = CDHandBook.datas.getValues();
        for (let i = 0; i < config.length; ++i) {
            if (config[i].handbook == 3) {
                array.push(config[i]);
            }
        }
        return array;
    }

    /**获取装备图鉴列表 */
    public static getEquipHandBookData(): CDHandBook[] {
        let array: CDHandBook[] = [];
        let config = CDHandBook.datas.getValues();
        for (let i = 0; i < config.length; ++i) {
            if (config[i].handbook == 1) {
                array.push(config[i]);
            }
        }
        return array;
    }

    /**获取宠物图鉴列表 */
    public static getPetHandBookData(): CDHandBook[] {
        let array: CDHandBook[] = [];
        let config = CDHandBook.datas.getValues();
        for (let i = 0; i < config.length; ++i) {
            if (config[i].handbook == 2) {
                array.push(config[i]);
            }
        }
        return array;
    }

    /**获取图鉴状态 */
    public static getHandBookState(id: number) {
        let state = MyServer.sdPlayer.handBook.getStatus(id);
        return state;
    }

    /**赋值宠物数据
     * 
     * @param typeList 类型
     * @param idList ID数组
     *  @param showType 标签类型
     *  @param group 部位分类
     */
    public static fullPetData(typeList: number[], idList: number[]) {
        let config = this.getPetHandBookData();
        for (let i = 0; i < config.length; ++i) {
            idList.push(config[i].itemid);
            typeList.push(config[i].id);
        }
    }
    /**赋值怪物数据
     * 
     * @param typeList 类型
     * @param idList ID数组
     *  @param group 部位分类
     */
    public static fullMonsterData(idList: number[], group: number) {
        let config = this.getBookDtByGroup(tujianTagType.MONSTER, group);
        for (let i = 0; i < config.length; ++i) {
            idList.push(config[i].id);
        }
    }

    /**获取底部装备分类按钮图片名 */
    public static getGroupEquipFramesName(): string[] {
        let groupEquipFramesName = ['jian', 'fazhang', 'bishou', 'dunpai',
            'faqi', 'toukui', 'xianglian', 'yifu', 'hushou', 'jiezhi', 'xiezi'];
        return groupEquipFramesName;
    }

    /**获取底部怪物分类按钮图片名 */
    public static getGroupMonsterFramesName(): string[] {
        let getGroupMonsterFramesName = ['senlin', 'huangye', 'zhaoze', 'bingyuan',
            'daoyu'];
        return getGroupMonsterFramesName;
    }
}
