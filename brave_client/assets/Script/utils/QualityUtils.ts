import { E_Quality } from "../data/defs/com/E_Quality";

/**
 * 品质相关工具
 */
export abstract class QualityUtils {

    /**品质描述 */
    private static readonly QUALITY_DESC = [
        '',
        '普通',
        '优秀',
        '精良',
        '史诗',
        '传奇',
        '神话',
    ];

    /**品质颜色 */
    private static readonly QUALITY_COLOR = [
        cc.Color.BLACK,
        cc.Color.WHITE,
        new cc.Color().fromHEX('5aff14'),//绿色
        new cc.Color().fromHEX('77fffa'),//蓝色
        cc.color(0x99, 0x33, 0xfa, 0xff),
        new cc.Color().fromHEX('fe892b'),//橙色
        new cc.Color().fromHEX('ff654f'),//红色
    ];

    /**系统聊天颜色 */
    private static readonly CAHT_QUALITY_COLOR = [
        cc.Color.BLACK,
        cc.Color.WHITE,
        new cc.Color().fromHEX('08b739'),//绿色
        new cc.Color().fromHEX('07e4dc'),//蓝色
        new cc.Color().fromHEX('a822d4'),//紫色
        new cc.Color().fromHEX('fe892b'),//橙色
        new cc.Color().fromHEX('ff654f'),//红色
    ];


    /**
     * 获取品质描述
     * @param quality 
     */
    public static getQualityDesc(quality: E_Quality): string {
        return this.QUALITY_DESC[quality];
    }


    /**
     * 获取品质颜色
     * @param quality 
     * @returns 
     */
    public static getQualityColor(quality: E_Quality): cc.Color {
        return this.QUALITY_COLOR[quality];
    }
    /**
 * 获取品质颜色
 * @param quality 
 * @returns 
 */
    public static getChatQualityColor(quality: E_Quality): cc.Color {
        return this.CAHT_QUALITY_COLOR[quality];
    }

}