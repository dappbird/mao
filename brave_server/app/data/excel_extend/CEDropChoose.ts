import { HashMap } from "../../api/struct/HashMap";
import { CDDropChoose } from "../excel/CDDropChoose";


/**
 * 扩展-掉落组
 */
export abstract class CEDropChoose {

    /**数据 每组的配置队列*/
    public static datas = new HashMap<number, CDDropChoose[]>();


    /**初始化 */
    public static init(): void {
        const vs = CDDropChoose.datas.getValues();
        for (let i = 0, len = vs.length; i < len; i++) {
            let list = this.datas.get(vs[i].chooseid);
            if (!list) {
                list = [];
                this.datas.put(vs[i].chooseid, list);
            }
            list.push(vs[i]);
        }
    }


    /** 获取数据*/
    public static getData(chooseID: number): CDDropChoose[] {
        return this.datas ? this.datas.get(chooseID) : null;
    }
}