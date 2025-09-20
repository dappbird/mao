import { SortUtils } from "../api/math/SortUtils";
import { CDItem } from "../data/excel/CDItem";
import { E_BagType } from "../data/defs/com/E_BagType";
import { E_ItemType } from "../data/defs/item/E_ItemType";
import { MyServer } from "../data/MyServer";
import { SDEquip } from "../data/server/SDEquip";


/**
 * 背包工具
 */
export abstract class BagUtils {


    /**
     * 获取对应类型的类型和id
     * @param bagType 
     * @param types 
     * @param ids 
     * @param player 
     * @returns 
     */
    public static loadBagtypeID(bagType: E_BagType, types: E_ItemType[], ids: number[], player = MyServer.sdPlayer): void {
        if (!player) {
            return;
        }

        //清空数组
        types.length = 0;
        ids.length = 0;

        switch (bagType) {
            case E_BagType.Equip:
                {
                    //equip
                    {
                        const ks = player.equipManager.getEquipKeys();
                        for (let i = 0, len = ks.length; i < len; i++) {
                            types.push(E_ItemType.Equip);
                            ids.push(ks[i]);
                        }
                    }
                }
                break;

            default:
                {
                    const ks = player.getItemNumKeys();
                    for (let i = 0, len = ks.length; i < len; i++) {
                        const k = ks[i];
                        const config = CDItem.getData(k);
                        if (config && config.bagType === bagType) {
                            types.push(config.itemType);
                            ids.push(k);
                        }
                    }
                }
                break;
        }
    }


    /**
    * 对id进行排序
    * @param bagIds 
    */
    public static sortBagIDs(bagIds: number[][], player = MyServer.sdPlayer): void {
        if (!player || !bagIds) {
            return;
        }

        //装备
        SortUtils.quickSort(bagIds[E_BagType.Equip], (id1: number, id2: number) => {
            return this.sortEquip(id1, id2, player);
        });

        SortUtils.quickSort(bagIds[E_BagType.Item], (id1: number, id2: number) => {
            return this.sortItem(id1, id2);
        });

        SortUtils.quickSort(bagIds[E_BagType.MagicCrystal], (id1: number, id2: number) => {
            return this.sortItem(id1, id2);
        });
    }


    /**
     * 默认排序
     * @param c1 
     * @param c2 
     * @returns 
     */
    public static comSort(c1: CDItem, c2: CDItem): number {
        if (!c1 || !c2) {
            return c1 ? -1 : 1;
        }
        if (c1.color !== c2.color) {
            return c1.color > c2.color ? -1 : 1;
        }
        if (c1.order !== c2.order) {
            return c1.order < c2.order ? 1 : -1;
        }
        if (c1.id !== c2.id) {
            return c1.id < c2.id ? -1 : 1;
        }
        return 0;
    }


    /**
     * 排序装备
     * @param id1 
     * @param id2 
     * @param player 
     * @returns 
     */
    public static sortEquip(id1: number, id2: number, player = MyServer.sdPlayer): number {
        const e1 = player.equipManager.getEquip(id1);
        const e2 = player.equipManager.getEquip(id2);
        if (!e1 || !e2) {
            return e1 ? -1 : 1;
        }

        const c1 = SDEquip.getItemConfig(e1);
        const c2 = SDEquip.getItemConfig(e2);
        const v = this.comSort(c1, c2);
        if (v !== 0) {
            return v;
        }

        return id1 < id2 ? -1 : 1;
    }


    /**
     * 排序道具
     * @param id1 
     * @param id2 
     * @returns 
     */
    public static sortItem(id1: number, id2: number): number {
        const c1 = CDItem.getData(id1);
        const c2 = CDItem.getData(id2);
        return this.comSort(c1, c2);;
    }


}