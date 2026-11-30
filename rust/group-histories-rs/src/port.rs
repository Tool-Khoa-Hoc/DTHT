#![forbid(unsafe_code)]

use serde_json::{Map, Value};
use std::collections::HashMap;

fn field(value: &Value, name: &str) -> Value {
    value
        .get(name)
        .cloned()
        .unwrap_or_else(crate::js::undefined)
}

fn nullish(value: &Value) -> bool {
    value.is_null() || crate::js::is_undefined(value)
}

fn truthy(value: &Value) -> bool {
    match value {
        Value::Null => false,
        Value::Bool(v) => *v,
        Value::Number(v) => v.as_f64().is_some_and(|n| n != 0.0 && !n.is_nan()),
        Value::String(v) => !v.is_empty(),
        _ => !crate::js::is_undefined(value),
    }
}

fn or(value: Value, fallback: Value) -> Value {
    if truthy(&value) { value } else { fallback }
}

fn coalesce(value: Value, fallback: Value) -> Value {
    if nullish(&value) { fallback } else { value }
}

fn js_string(value: &Value) -> String {
    if crate::js::is_undefined(value) {
        return "undefined".into();
    }
    match value {
        Value::Null => "null".into(),
        Value::String(s) => s.clone(),
        Value::Bool(v) => v.to_string(),
        Value::Number(n) => n.to_string(),
        Value::Array(a) => a
            .iter()
            .map(|v| {
                if nullish(v) {
                    String::new()
                } else {
                    js_string(v)
                }
            })
            .collect::<Vec<_>>()
            .join(","),
        Value::Object(_) => "[object Object]".into(),
    }
}

fn js_number(value: &Value) -> Value {
    let number = match value {
        Value::Number(n) => return Value::Number(n.clone()),
        Value::Null => 0.0,
        Value::Bool(v) => {
            if *v {
                1.0
            } else {
                0.0
            }
        }
        _ => {
            let s = js_string(value);
            let s = s.trim();
            if s.is_empty() {
                0.0
            } else {
                s.parse::<f64>().unwrap_or(f64::NAN)
            }
        }
    };
    crate::js::number(number)
}

fn object(pairs: impl IntoIterator<Item = (&'static str, Value)>) -> Value {
    let mut out = Map::new();
    for (name, value) in pairs {
        out.insert(name.into(), value);
    }
    Value::Object(out)
}

fn combos(raw: &Value) -> Vec<Value> {
    if !truthy(raw) {
        return Vec::new();
    }
    let parts: Vec<String> = if let Value::Array(items) = raw {
        items.iter().map(js_string).collect()
    } else {
        js_string(raw)
            .split(&['/', ';', ','][..])
            .map(str::to_owned)
            .collect()
    };
    parts
        .into_iter()
        .map(|s| s.trim().to_uppercase())
        .filter(|s| !s.is_empty())
        .map(Value::String)
        .collect()
}

fn method(raw: &Value) -> Value {
    if !truthy(raw) {
        return Value::String("other".into());
    }
    let key = js_string(raw).trim().to_uppercase();
    let result = match key.as_str() {
        "THPT_QG" | "THPT" => "thpt",
        "HOC_BA" | "HB" => "hocba",
        "V-ACT" => "vact",
        "H-SCA" => "hsca",
        "BCA_COMBINED" => "bca",
        "V-SAT" => "vsat",
        "COMPOSITE_100" | "INTEGRATED_100" => "combined",
        "HSA" => "hsa",
        "VACT" => "vact",
        "TSA" => "tsa",
        "SPT" => "spt",
        "HSCA" => "hsca",
        "BCA" => "bca",
        "VSAT" => "vsat",
        "COMBINED" => "combined",
        "DIRECT" => "direct",
        _ => "other",
    };
    Value::String(result.into())
}

fn year_number(value: &Value) -> f64 {
    match js_number(value) {
        Value::Number(n) => n.as_f64().unwrap_or(f64::NAN),
        _ => f64::NAN,
    }
}

pub fn group_histories(records: Value) -> Result<Value, String> {
    let rows = match records {
        Value::Array(rows) => rows,
        Value::String(_) => return Ok(Value::Array(Vec::new())),
        _ => return Err("TypeError: records is not iterable".into()),
    };
    let mut groups: Vec<Value> = Vec::new();
    let mut indexes: HashMap<String, usize> = HashMap::new();
    for raw in &rows {
        let cutoff = field(raw, "cutoff");
        if nullish(&cutoff) {
            continue;
        }
        let school_code = field(raw, "school_code");
        let school_name = or(field(raw, "school_name"), Value::Null);
        let major_code = or(field(raw, "major_code"), Value::Null);
        let major_name = field(raw, "major_name");
        let codes = combos(&field(raw, "combo"));
        let combo = if codes.is_empty() {
            Value::Null
        } else {
            Value::String(codes.iter().map(js_string).collect::<Vec<_>>().join("/"))
        };
        let method = method(&field(raw, "method"));
        let scale = coalesce(field(raw, "scale"), Value::Null);
        let cutoff = js_number(&cutoff);
        let year = field(raw, "year");
        let quota = coalesce(field(raw, "quota"), Value::Null);
        let segment = or(field(raw, "segment"), Value::String("chung".into()));
        let reliability = or(field(raw, "reliability"), Value::Null);
        let source_url = field(raw, "source_url");
        let source_date = or(field(raw, "source_date"), Value::Null);
        let verified = Value::Bool(truthy(&field(raw, "verified")));
        let key = [
            js_string(&school_code),
            js_string(&or(major_code.clone(), Value::String(String::new()))),
            js_string(&major_name),
            js_string(&or(combo.clone(), Value::String(String::new()))),
            js_string(&method),
            js_string(&segment),
        ]
        .join("|");
        let index = *indexes.entry(key).or_insert_with(|| {
            groups.push(object([
                ("schoolCode", school_code),
                ("schoolName", school_name),
                ("majorCode", major_code),
                ("majorName", major_name),
                ("combo", combo),
                ("combos", Value::Array(codes)),
                ("method", method),
                ("scale", scale),
                ("segment", segment),
                ("reliability", reliability.clone()),
                ("history", Value::Array(Vec::new())),
                ("sources", Value::Array(Vec::new())),
            ]));
            groups.len() - 1
        });
        let group = &mut groups[index];
        if let Some(history) = group.get_mut("history").and_then(Value::as_array_mut) {
            history.push(object([
                ("year", year.clone()),
                ("cutoff", cutoff),
                ("quota", quota),
                ("reliability", reliability),
            ]));
        }
        if let Some(sources) = group.get_mut("sources").and_then(Value::as_array_mut) {
            sources.push(object([
                ("year", year),
                ("url", source_url),
                ("date", source_date),
                ("verified", verified),
            ]));
        }
    }
    for group in &mut groups {
        if let Some(history) = group.get_mut("history").and_then(Value::as_array_mut) {
            history.sort_by(|a, b| {
                year_number(&field(b, "year"))
                    .partial_cmp(&year_number(&field(a, "year")))
                    .unwrap_or(std::cmp::Ordering::Equal)
            });
            let latest = history.first().map(|h| field(h, "reliability"));
            if let Some(value) = latest.filter(|v| !nullish(v)) {
                group["reliability"] = value;
            }
        }
    }
    Ok(Value::Array(groups))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_and_non_iterable() {
        assert_eq!(
            group_histories(Value::Array(vec![])).ok(),
            Some(Value::Array(vec![]))
        );
        assert!(group_histories(Value::Null).is_err());
    }

    #[test]
    fn groups_and_sorts() {
        let records = serde_json::json!([
            {"school_code":"A","major_name":"M","combo":"b00/a01","method":"THPT_QG","cutoff":20,"year":2024,"reliability":"B"},
            {"school_code":"A","major_name":"M","combo":"b00/a01","method":"THPT_QG","cutoff":21,"year":2025,"reliability":"A"}
        ]);
        let groups = group_histories(records).unwrap_or(Value::Null);
        assert_eq!(groups[0]["history"][0]["year"], 2025);
        assert_eq!(groups[0]["reliability"], "A");
        assert_eq!(groups[0]["combos"], serde_json::json!(["B00", "A01"]));
    }
}
