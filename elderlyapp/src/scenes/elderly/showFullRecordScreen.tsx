import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import React, { useState, useEffect } from "react";
import { Button, ButtonText } from "@/components/ui/button";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "@/src/model/Root";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { DoctorNote, Prescription, recordFields, RecordForm, Vital } from "@/src/model/Record";
import { useAuth } from "@/src/navigations/AuthContext";
import { Modal, ModalBody, ModalCloseButton, ModalContent, ModalFooter, ModalHeader } from "@/components/ui/modal";
import { Platform, ScrollView, TextInput, Alert } from "react-native";
import { Input, InputField } from "@/components/ui/input";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { CloseIcon, Icon } from "@/components/ui/icon";
import { createRecord, deleteRecordItem, getRecord, updateRecord } from "@/src/services/api";
import { Textarea, TextareaInput } from "@/components/ui/textarea";
import { HStack } from "@/components/ui/hstack";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Box } from "@/components/ui/box";

type CategoryScreenRouteProp = RouteProp<RootStackParamList, "Category">;
type CategoryScreenNavProp = NativeStackNavigationProp<
    RootStackParamList,
    "Category"
>;

export default function CategoryScreen({
    route,
    navigation,
}: {
    route: CategoryScreenRouteProp;
    navigation: CategoryScreenNavProp;
}) {
    const { type, label } = route.params;
    const [modalVisible, setModalVisible] = useState(false);
    const [formData, setFormData] = useState<RecordForm>({}); 
    const [date, setDate] = useState<Date>(new Date());
    const [showDate, setShowDate] = useState<boolean>(false);
    const { authData } = useAuth(); 
    const elderlyId = authData._id;
    console.log("Elderly ID in CategoryScreen:", elderlyId);

    const [records, setRecords] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    console.log("Record type value:", type);

    const initialVitalForm: Vital = {
        bloodPressure: "",
        heartRate: undefined,
        bloodSugar: undefined,
        weight: undefined,
        others: "",
    };

    const initialNoteForm: DoctorNote = {
        doctorName: "",
        visitReason: "",
        notes: "",
        diagnosis: "",
    };

    const initialPrescriptionForm: Prescription = {
        medicationName: "",
        dosage: "",
        frequency: "",
        duration: "",
        instructions: "",
    };

    const [vitalForm, setVitalForm] = useState<Vital>(initialVitalForm);
    const [noteForm, setNoteForm] = useState<DoctorNote>(initialNoteForm);
    const [prescriptionForm, setPrescriptionForm] = useState<Prescription>(initialPrescriptionForm);

    const fetchData = async () => {
        try {
            setLoading(true);

            const data = await getRecord(elderlyId);

            if (type === "personalDetails") {
                setRecords(data.personalDetails?.vitals || []);
            } else if (type === "doctorsNotes") {
                setRecords(data.doctorsNotes || []);
            } else if (type === "prescriptions") {
                setRecords(data.prescriptions || []);
            } else {
                setRecords([]); 
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [elderlyId]);

    const clearAllForms = () => {
        setVitalForm(initialVitalForm);
        setNoteForm(initialNoteForm);
        setPrescriptionForm(initialPrescriptionForm);
        setFormData({});
        setDate(new Date());
    };

    const handleOpenModal = () => {
        clearAllForms(); 
        setModalVisible(true);
    };


    const handleCloseModal = () => {
        setModalVisible(false);
        clearAllForms(); 
    };

    const handleConfirm = async () => {
        try {
            let value: any;

            if (type === "personalDetails") {
                value = { ...vitalForm, date: date.toISOString() };
            } else if (type === "doctorsNotes") {
                value = { ...noteForm, date: date.toISOString() };
            } else if (type === "prescriptions") {
                value = { ...prescriptionForm, date: date.toISOString() };
            }

            const res = await getRecord(elderlyId);
            if (res.status === 404) {
                const newRecord = {
                    elderlyId,
                    personalDetails: { conditions: [], allergies: [], vitals: [] },
                    doctorsNotes: [],
                    prescriptions: [],
                };

                if (type === "personalDetails") {
                    newRecord.personalDetails.vitals.push(value);
                } else if (type === "doctorsNotes") {
                    newRecord.doctorsNotes.push(value);
                } else if (type === "prescriptions") {
                    newRecord.prescriptions.push(value);
                }

                await createRecord(newRecord);
            } else {
                await updateRecord(elderlyId, type, value, false);
            }

            setModalVisible(false);
            clearAllForms(); 
            fetchData();
            
            Alert.alert("Success", `${label} record added successfully!`);
        } catch (err) {
            console.error("Error saving record:", err);
            Alert.alert("Error", "Failed to save record. Please try again.");
        }
    };

    const handleDeleteRecord = (recordIndex: number, recordDate: string) => {
        Alert.alert(
            "Delete Record",
            `Are you sure you want to delete this ${label.toLowerCase()} record from ${new Date(recordDate).toLocaleDateString()}?`,
            [
                {
                    text: "Cancel",
                    style: "cancel"
                },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: () => confirmDeleteRecord(recordIndex)
                }
            ]
        );
    };

    const confirmDeleteRecord = async (recordIndex: number) => {
        try {
            
            const recordToDelete = records[recordIndex];
            if (!recordToDelete || !recordToDelete._id) {
                Alert.alert("Error", "Cannot find record to delete.");
                return;
            }

            let section = type;
            if (type === "personalDetails") {
                section = "personal"; 
            } else if (type === "doctorsNotes") {
                section = "doctorsNotes";
            } else if (type === "prescriptions") {
                section = "prescriptions";
            }

            await deleteRecordItem(elderlyId, section, recordToDelete._id);
            
            await fetchData(); 
            Alert.alert("Success", "Record deleted successfully!");
        } catch (err) {
            console.error("Error deleting record:", err);
            Alert.alert("Error", "Failed to delete record. Please try again.");
        }
    };

    const handleClearForm = () => {
        Alert.alert(
            "Clear Form",
            "Are you sure you want to clear all form data?",
            [
                {
                    text: "Cancel",
                    style: "cancel"
                },
                {
                    text: "Clear",
                    style: "destructive",
                    onPress: clearAllForms
                }
            ]
        );
    };

    return (
        <VStack className="flex-1 p-4 space-y-4">
            <Heading>{label}</Heading>
            
            {loading ? (
                <Text>Loading...</Text>
            ) : (
                records.length > 0 ? (
                    records.map((rec, idx) => (
                        <Card key={idx} className="p-4 border bg-blue-200 rounded-xl mb-3">
                            <HStack className="justify-between items-start mb-2">
                                <Text bold className="flex-1">
                                    Date: {new Date(rec.date).toLocaleDateString()}
                                </Text>
                                
                                {/* Delete button */}
                                <Button
                                    onPress={() => handleDeleteRecord(idx, rec.date)}
                                    variant="outline"
                                    size="sm"
                                    className=" border-black"
                                >
                                    <HStack className="items-center space-x-1">
                                        <Ionicons name="trash" size={14} color="black" />
                                        <ButtonText className="text-black text-xs ml-2">Delete</ButtonText>
                                    </HStack>
                                </Button>
                            </HStack>

                            {type === "personalDetails" && (
                                <VStack className="space-y-1">
                                    <Text>Blood Pressure: {rec.bloodPressure || "N/A"}</Text>
                                    <Text>Heart Rate: {rec.heartRate || "N/A"}</Text>
                                    <Text>Blood Sugar: {rec.bloodSugar || "N/A"}</Text>
                                    <Text>Weight: {rec.weight || "N/A"}</Text>
                                    <Text>Others: {rec.others || "N/A"}</Text>
                                </VStack>
                            )}

                            {type === "doctorsNotes" && (
                                <VStack className="space-y-1">
                                    <Text>Doctor: {rec.doctorName || "N/A"}</Text>
                                    <Text>Reason: {rec.visitReason || "N/A"}</Text>
                                    <Text>Notes: {rec.notes || "N/A"}</Text>
                                    <Text>Diagnosis: {rec.diagnosis || "N/A"}</Text>
                                </VStack>
                            )}

                            {type === "prescriptions" && (
                                <VStack className="space-y-1">
                                    <Text>Medication: {rec.medicationName || "N/A"}</Text>
                                    <Text>Dosage: {rec.dosage || "N/A"}</Text>
                                    <Text>Frequency: {rec.frequency || "N/A"}</Text>
                                    <Text>Duration: {rec.duration || "N/A"}</Text>
                                    <Text>Instructions: {rec.instructions || "N/A"}</Text>
                                </VStack>
                            )}
                        </Card>
                    ))
                ) : (
                    <Box className="flex-1 items-center justify-center py-10">
                        <Ionicons name="document-outline" size={60} color="#9CA3AF" />
                        <Text className="text-gray-500 text-center mt-4">
                            No {label.toLowerCase()} records yet.{'\n'}
                            Tap the button below to add your first record.
                        </Text>
                    </Box>
                )
            )}

            <Button
                className="mt-auto absolute bottom-4 left-6 right-6 bg-black text-white"
                size="lg"
                onPress={handleOpenModal}
            >
                <HStack className="items-center space-x-2">
                    <Ionicons name="add" size={20} color="white" />
                    <ButtonText className="text-white">Add New {label}</ButtonText>
                </HStack>
            </Button>

            <Modal isOpen={modalVisible} onClose={handleCloseModal}>
                <ModalContent className="400px bg-white">
                    <ModalHeader>
                        <Heading size="md">Add {label} Record</Heading>
                        <ModalCloseButton className="relative mr-2">
                            <Icon
                                as={CloseIcon}
                                size="md"
                                className="mr-6 stroke-background-400 group-[:hover]/modal-close-button:stroke-background-700 group-[:active]/modal-close-button:stroke-background-900 group-[:focus-visible]/modal-close-button:stroke-background-900"
                            />
                        </ModalCloseButton>
                    </ModalHeader>

                    <ModalBody>
                        <ScrollView showsVerticalScrollIndicator={false} className="bg-white">
                            {type === "personalDetails" && (
                                <>
                                    <Text>Blood Pressure</Text>
                                    <Input className="mb-2">
                                        <InputField
                                            placeholder="e.g., 120/80"
                                            value={vitalForm.bloodPressure}
                                            onChangeText={(val) => setVitalForm({ ...vitalForm, bloodPressure: val })}
                                        />
                                    </Input>

                                    <Text>Heart Rate (bpm)</Text>
                                    <Input className="mb-2">
                                        <InputField
                                            placeholder="e.g., 72"
                                            keyboardType="numeric"
                                            value={vitalForm.heartRate?.toString() || ""}
                                            onChangeText={(val) =>
                                                setVitalForm({ ...vitalForm, heartRate: val ? Number(val) : undefined })
                                            }
                                        />
                                    </Input>

                                    <Text>Blood Sugar (mg/dL)</Text>
                                    <Input className="mb-2">
                                        <InputField
                                            placeholder="e.g., 100"
                                            keyboardType="numeric"
                                            value={vitalForm.bloodSugar?.toString() || ""}
                                            onChangeText={(val) =>
                                                setVitalForm({ ...vitalForm, bloodSugar: val ? Number(val) : undefined })
                                            }
                                        />
                                    </Input>

                                    <Text>Weight (kg)</Text>
                                    <Input className="mb-2">
                                        <InputField
                                            placeholder="e.g., 70"
                                            keyboardType="numeric"
                                            value={vitalForm.weight?.toString() || ""}
                                            onChangeText={(val) =>
                                                setVitalForm({ ...vitalForm, weight: val ? Number(val) : undefined })
                                            }
                                        />
                                    </Input>

                                    <Text>Other Notes</Text>
                                    <Textarea className="mb-2">
                                        <TextareaInput
                                            placeholder="Additional notes..."
                                            value={vitalForm.others || ""}
                                            onChangeText={(val) => setVitalForm({ ...vitalForm, others: val })}
                                        />
                                    </Textarea>
                                </>
                            )}

                            {type === "doctorsNotes" && (
                                <>
                                    <Text>Doctor Name</Text>
                                    <Input className="mb-2">
                                        <InputField
                                            placeholder="Dr. Smith"
                                            value={noteForm.doctorName || ""}
                                            onChangeText={(val) => setNoteForm({ ...noteForm, doctorName: val })}
                                        />
                                    </Input>

                                    <Text>Visit Reason</Text>
                                    <Input className="mb-2">
                                        <InputField
                                            placeholder="Routine checkup, follow-up, etc."
                                            value={noteForm.visitReason || ""}
                                            onChangeText={(val) =>
                                                setNoteForm({ ...noteForm, visitReason: val })
                                            }
                                        />
                                    </Input>

                                    <Text>Notes</Text>
                                    <Textarea className="mb-2">
                                        <TextareaInput
                                            placeholder="Doctor's notes and observations..."
                                            value={noteForm.notes || ""}
                                            onChangeText={(val) => setNoteForm({ ...noteForm, notes: val })}
                                            style={{ minHeight: 80 }}
                                        />
                                    </Textarea>

                                    <Text>Diagnosis</Text>
                                    <Textarea className="mb-2">
                                        <TextareaInput
                                            placeholder="Medical diagnosis..."
                                            value={noteForm.diagnosis || ""}
                                            onChangeText={(val) => setNoteForm({ ...noteForm, diagnosis: val })}
                                        />
                                    </Textarea>
                                </>
                            )}

                            {type === "prescriptions" && (
                                <>
                                    <Text>Medication Name</Text>
                                    <Input className="mb-2">
                                        <InputField
                                            placeholder="e.g., Aspirin"
                                            value={prescriptionForm.medicationName || ""}
                                            onChangeText={(val) =>
                                                setPrescriptionForm({ ...prescriptionForm, medicationName: val })
                                            }
                                        />
                                    </Input>

                                    <Text>Dosage</Text>
                                    <Input className="mb-2">
                                        <InputField
                                            placeholder="e.g., 100mg"
                                            value={prescriptionForm.dosage || ""}
                                            onChangeText={(val) => setPrescriptionForm({ ...prescriptionForm, dosage: val })}
                                        />
                                    </Input>

                                    <Text>Frequency</Text>
                                    <Input className="mb-2">
                                        <InputField
                                            placeholder="e.g., Once daily, Twice daily"
                                            value={prescriptionForm.frequency || ""}
                                            onChangeText={(val) =>
                                                setPrescriptionForm({ ...prescriptionForm, frequency: val })
                                            }
                                        />
                                    </Input>

                                    <Text>Duration</Text>
                                    <Input className="mb-2">
                                        <InputField
                                            placeholder="e.g., 7 days, 2 weeks"
                                            value={prescriptionForm.duration || ""}
                                            onChangeText={(val) =>
                                                setPrescriptionForm({ ...prescriptionForm, duration: val })
                                            }
                                        />
                                    </Input>

                                    <Text>Instructions</Text>
                                    <Textarea className="mb-2">
                                        <TextareaInput
                                            placeholder="Take with food, before meals, etc."
                                            value={prescriptionForm.instructions || ""}
                                            onChangeText={(val) =>
                                                setPrescriptionForm({ ...prescriptionForm, instructions: val })
                                            }
                                        />
                                    </Textarea>
                                </>
                            )}

                            {/* Date picker for all types */}
                            <Text>Date</Text>
                            <Input className="mb-4">
                                <InputField
                                    placeholder="Select Date"
                                    value={date.toDateString()}
                                    editable={false}
                                    onPressIn={() => setShowDate(true)}
                                />
                            </Input>

                            {showDate && (
                                <DateTimePickerModal
                                    isVisible={showDate}
                                    mode="date"
                                    date={date}
                                    display={Platform.OS === "ios" ? "inline" : "spinner"}
                                    onConfirm={(selectedDate) => {
                                        setShowDate(false);
                                        setDate(selectedDate);
                                        setFormData((prev) => ({
                                            ...prev,
                                            date: selectedDate.toISOString(),
                                        }));
                                    }}
                                    onCancel={() => setShowDate(false)}
                                    pickerContainerStyleIOS={{
                                        alignItems: "center", 
                                    }}
                                />
                            )}
                        </ScrollView>
                    </ModalBody>

                    <ModalFooter>
                        <HStack className="space-x-2">
                            <Button variant="outline" onPress={handleClearForm} className="flex-1 bg-red-500">
                                <HStack className="items-center space-x-1">
                                    <Ionicons name="refresh" size={16} color="white" />
                                    <ButtonText className="text-white">Clear</ButtonText>
                                </HStack>
                            </Button>
                            
                            <Button variant="solid" onPress={handleConfirm} className="flex-1 bg-blue-500 ml-2">
                                <HStack className="items-center space-x-1 ">
                                    <Ionicons name="checkmark" size={16} color="white" />
                                    <ButtonText className="text-white">Save Record</ButtonText>
                                </HStack>
                            </Button>
                        </HStack>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </VStack>
    );
}