import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDBuyTimeLimit {
	/**限购id*/
	id,
	/**限购类型--0永久，1日，2周3月4.每期*/
	limitType,
	/**限购次数*/
	times,

	/**枚举数量*/
	EnumCount
}



export class CDBuyTimeLimit{
	/**限购id*/
	public id: number;
	/**限购类型--0永久，1日，2周3月4.每期*/
	public limitType: number;
	/**限购次数*/
	public times: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDBuyTimeLimit.id: return this.id;
			case E_CDBuyTimeLimit.limitType: return this.limitType;
			case E_CDBuyTimeLimit.times: return this.times;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDBuyTimeLimit.id: this.id = v; break;
			case E_CDBuyTimeLimit.limitType: this.limitType = v; break;
			case E_CDBuyTimeLimit.times: this.times = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDBuyTimeLimit> = new HashMap<number, CDBuyTimeLimit>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDBuyTimeLimit[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDBuyTimeLimit();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].limitType = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].times = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDBuyTimeLimit{
		return this.datas ? this.datas.get(id) : null;
	}
}
