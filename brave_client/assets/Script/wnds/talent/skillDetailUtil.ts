import { CDSkillEffect } from "../../data/excel/CDSkillEffect";
/**
 * 填充技能描述数值
 */
export class skillDetailUtil {
    /**技能描述数值获取
     * 
     * @param effID CDSkillEffect表 ID
     * @param type  CDSkillEffect表 对应参数类型
     * @param skillLv 技能等级
     */
    private static getSkillDetailValue(effID: string, type: string, skillLv: number): string[] {
        let skillEffConfig = CDSkillEffect.getData(+effID);
        let showNum = '';
        let replaceType = '';
        if (type == 'para_1') {
            let para_1 = skillEffConfig[type];
            let paraGrow_1 = skillEffConfig.paraGrow_1 > 0 ? skillEffConfig.paraGrow_1 : 0;
            //百分比公式计算
            let final = (para_1 + paraGrow_1 * (skillLv - 1)) / 100;
            showNum += final.toFixed(1);
            replaceType += '%.f%';

        } else if (type == 'para_2') {
            let para_2 = skillEffConfig[type];
            let paraGrow_2 = skillEffConfig.paraGrow_2 > 0 ? skillEffConfig.paraGrow_2 : 0;
            let percent = this.isShowSkillEffPercent(skillEffConfig) ? '%' : '';
            showNum += (para_2 / 100) + (paraGrow_2 / 100) + percent;
            replaceType += '%d';

        } else if (type == 'rate') {
            /**概率公式计算 */
            let final = (skillEffConfig.rate + (skillLv - 1) * skillEffConfig.rateGrow) / 100;
            showNum += final.toFixed(1);
            replaceType += '%.f%'
        }
        return [showNum, replaceType];
    }

    /**是否显示百分号 */
    private static isShowSkillEffPercent(skillEffConfig: CDSkillEffect): boolean {
        let et = skillEffConfig.effectType;
        if (et === 230 ||
            et === 231 ||
            et === 232 ||
            et === 233 ||
            et === 234 ||
            et === 240 ||
            et === 241 ||
            et === 242 ||
            et === 243 ||
            et === 244 ||
            et === 250 ||
            et === 251 ||
            et === 252 ||
            et === 253 ||
            et === 260 ||
            et === 261 ||
            et === 270 ||
            et === 271 ||
            et === 280 ||
            et === 281 ||
            et === 290 ||
            et === 291 ||
            et === 292 ||
            et === 293 ||
            et === 300 ||
            et === 301 ||
            et === 310 ||
            et === 311) {
            return true;
        }

        return false;
    }

    /**填充技能描述数值
     * 
     * @param noteParam  技能数值参数
     * @param skillLv 当前技能等级
     * @param des   初始描述
     * @returns 
     */
    public static getSkillDes(noteParam: string[], skillLv: number, des: string): string {
        for (let i = 0; i < noteParam.length; ++i) {
            let strArr = noteParam[i].split(',');
            let showArr = skillDetailUtil.getSkillDetailValue(strArr[0], strArr[1], skillLv);
            des = des.replace(showArr[1], showArr[0]);
        }
        return des;
    }

}
