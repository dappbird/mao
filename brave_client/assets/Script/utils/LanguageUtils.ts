import { CDLanguage } from "../data/excel/CDLanguage";

/**
 * 装备相关工具
 */
export abstract class LanguageUtils {


    /**
     * 获取指定语言
     * @param id 
     */
    public static getV(id: number, defaultv = ' @' + id + '@ '): string {
        const v = CDLanguage.getData(id);
        return (v && v.desc.length > 0) ? v.desc : defaultv;
    }
}