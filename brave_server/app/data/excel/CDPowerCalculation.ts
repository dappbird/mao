import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDPowerCalculation {
	/**编号(主键)*/
	id,
	/**每点战力值*/
	power,
	/**图标*/
	icon,
	/**名称*/
	name,

	/**枚举数量*/
	EnumCount
}



export class CDPowerCalculation{
	/**编号(主键)*/
	public id: number;
	/**每点战力值*/
	public power: number;
	/**图标*/
	public icon: string;
	/**名称*/
	public name: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDPowerCalculation.id: return this.id;
			case E_CDPowerCalculation.power: return this.power;
			case E_CDPowerCalculation.icon: return this.icon;
			case E_CDPowerCalculation.name: return this.name;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDPowerCalculation.id: this.id = v; break;
			case E_CDPowerCalculation.power: this.power = v; break;
			case E_CDPowerCalculation.icon: this.icon = v; break;
			case E_CDPowerCalculation.name: this.name = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDPowerCalculation> = new HashMap<number, CDPowerCalculation>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDPowerCalculation[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDPowerCalculation();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].power = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].icon = byte.readString();
		}
		for (i = 0; i < size; i++) {
			list[i].name = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDPowerCalculation{
		return this.datas ? this.datas.get(id) : null;
	}
}
