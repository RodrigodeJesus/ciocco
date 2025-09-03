import { Theme } from "@/constants/Theme";
import * as React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface CalendarProps {
  selectedDate?: Date;
  onDateSelect: (date: Date) => void;
  visible: boolean;
  onClose: () => void;
}

function Calendar({ selectedDate, onDateSelect, visible, onClose }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = React.useState(new Date());
  
  const today = new Date();
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const firstDayWeekday = firstDayOfMonth.getDay();
  const daysInMonth = lastDayOfMonth.getDate();
  
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  
  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  
  const generateDays = () => {
    const days = [];
    
    // Dias vazios do início do mês
    for (let i = 0; i < firstDayWeekday; i++) {
      days.push(null);
    }
    
    // Dias do mês
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }
    
    return days;
  };
  
  const isSelected = (day: number) => {
    if (!selectedDate) return false;
    return selectedDate.getDate() === day && 
           selectedDate.getMonth() === month && 
           selectedDate.getFullYear() === year;
  };
  
  const isToday = (day: number) => {
    return today.getDate() === day && 
           today.getMonth() === month && 
           today.getFullYear() === year;
  };
  
  const handleDateSelect = (day: number) => {
    const selectedDate = new Date(year, month, day);
    onDateSelect(selectedDate);
    onClose();
  };
  
  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };
  
  const goToNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };
  
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.calendar}>
          <View style={styles.header}>
            <TouchableOpacity onPress={goToPreviousMonth} style={styles.navButton}>
              <Text style={styles.navButtonText}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.monthYear}>
              {monthNames[month]} {year}
            </Text>
            <TouchableOpacity onPress={goToNextMonth} style={styles.navButton}>
              <Text style={styles.navButtonText}>›</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.weekDays}>
            {weekDays.map((day) => (
              <Text key={day} style={styles.weekDay}>{day}</Text>
            ))}
          </View>
          
          <View style={styles.days}>
            {generateDays().map((day, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.day,
                  day && isSelected(day) && styles.selectedDay,
                  day && isToday(day) && !isSelected(day) && styles.todayDay,
                ]}
                onPress={() => day && handleDateSelect(day)}
                disabled={!day}
              >
                <Text style={[
                  styles.dayText,
                  day && isSelected(day) && styles.selectedDayText,
                  day && isToday(day) && !isSelected(day) && styles.todayDayText,
                ]}>
                  {day}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendar: {
    backgroundColor: Theme.colors.background,
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxWidth: 350,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Theme.colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonText: {
    fontSize: 20,
    color: Theme.colors.primary,
    fontWeight: 'bold',
  },
  monthYear: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  weekDays: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  weekDay: {
    flex: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  days: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  day: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  dayText: {
    fontSize: 16,
    color: Theme.colors.text,
  },
  selectedDay: {
    backgroundColor: Theme.colors.primary,
    borderRadius: 20,
  },
  selectedDayText: {
    color: Theme.colors.textLight,
    fontWeight: '600',
  },
  todayDay: {
    backgroundColor: Theme.colors.primaryMuted,
    borderRadius: 20,
  },
  todayDayText: {
    color: Theme.colors.primary,
    fontWeight: '600',
  },
  closeButton: {
    backgroundColor: Theme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeButtonText: {
    color: Theme.colors.textLight,
    fontSize: 16,
    fontWeight: '600',
  },
})

export { Calendar };

